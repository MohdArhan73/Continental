const { pool } = require('../config/db');
const crypto = require('crypto');
const { sendOTPEmail } = require('../config/mailer');

// Generate a random referral code like CONT-A7X9K2
function generateReferralCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let randomPart = '';
  for (let i = 0; i < 6; i++) {
    const index = crypto.randomInt(0, chars.length);
    randomPart += chars[index];
  }
  return `CONT-${randomPart}`;
}

// Keep trying until we get a referral code that doesn't exist yet
async function generateUniqueReferralCode() {
  while (true) {
    const code = generateReferralCode();
    const [existing] = await pool.query(
      'SELECT id FROM users WHERE referral_code = ? LIMIT 1',
      [code]
    );
    if (existing.length === 0) {
      return code;
    }
  }
}

// Generate a 6-digit OTP
function generateOTP() {
  return crypto.randomInt(100000, 1000000).toString();
}

// Hash password using Node's built-in crypto module
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

async function getAllUsersFromDB() {
  const [rows] = await pool.query(
    `SELECT 
      id, username, email, phone, email_verified, premium_member,
      profile_photo_key, referral_code, referred_by, role, status,
      last_login_at, created_at, updated_at
     FROM users`
  );
  return rows;
}

async function createUserInDB(userData) {
  const {
    username,
    email,
    phone,
    password,
    profile_photo_key = null,
    referred_by = null,
  } = userData;

  const password_hash = hashPassword(password);
  const referral_code = await generateUniqueReferralCode();

  const [result] = await pool.query(
    `INSERT INTO users (
      username,
      email,
      phone,
      password_hash,
      email_verified,
      premium_member,
      profile_photo_key,
      referral_code,
      referred_by,
      role,
      status,
      last_login_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      username,
      email,
      phone,
      password_hash,
      0, // email_verified
      0, // premium_member
      profile_photo_key,
      referral_code,
      referred_by,
      'user',   // role
      'active', // status
      null,     // last_login_at
    ]
  );

  // Return the newly created user without password_hash
  const [rows] = await pool.query(
    `SELECT 
      id, username, email, phone, email_verified, premium_member,
      profile_photo_key, referral_code, referred_by, role, status,
      last_login_at, created_at, updated_at
     FROM users WHERE id = ?`,
    [result.insertId]
  );

  return rows[0];
}

async function sendVerificationOTPInDB(email) {
  // 1. Check if user exists
  const [users] = await pool.query(
    'SELECT id, email, email_verified FROM users WHERE email = ? LIMIT 1',
    [email]
  );

  if (users.length === 0) {
    const err = new Error('User not found with this email');
    err.statusCode = 404;
    throw err;
  }

  const user = users[0];

  if (user.email_verified === 1) {
    const err = new Error('Email is already verified');
    err.statusCode = 400;
    throw err;
  }

  // 2. Generate 6-digit OTP valid for 10 minutes
  const otp = generateOTP();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  // 3. Save OTP and expiry directly in the users table
  await pool.query(
    'UPDATE users SET email_otp = ?, email_otp_expires_at = ? WHERE id = ?',
    [otp, expiresAt, user.id]
  );

  // 4. Send email via Nodemailer
  await sendOTPEmail(email, otp);

  return { email, expiresAt };
}

async function verifyEmailOTPInDB(email, otp) {
  // 1. Fetch user with OTP details
  const [users] = await pool.query(
    'SELECT id, email, email_verified, email_otp, email_otp_expires_at FROM users WHERE email = ? LIMIT 1',
    [email]
  );

  if (users.length === 0) {
    const err = new Error('User not found with this email');
    err.statusCode = 404;
    throw err;
  }

  const user = users[0];

  if (user.email_verified === 1) {
    const err = new Error('Email is already verified');
    err.statusCode = 400;
    throw err;
  }

  if (!user.email_otp || user.email_otp !== String(otp)) {
    const err = new Error('Invalid OTP');
    err.statusCode = 400;
    throw err;
  }

  // 2. Check expiry
  if (new Date() > new Date(user.email_otp_expires_at)) {
    await pool.query(
      'UPDATE users SET email_otp = NULL, email_otp_expires_at = NULL WHERE id = ?',
      [user.id]
    );
    const err = new Error('OTP has expired. Please request a new one.');
    err.statusCode = 400;
    throw err;
  }

  // 3. Mark email as verified and clear OTP columns
  await pool.query(
    'UPDATE users SET email_verified = 1, email_otp = NULL, email_otp_expires_at = NULL WHERE id = ?',
    [user.id]
  );

  return { email, email_verified: true };
}

module.exports = {
  getAllUsersFromDB,
  createUserInDB,
  sendVerificationOTPInDB,
  verifyEmailOTPInDB,
};