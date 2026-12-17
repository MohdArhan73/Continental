const userService = require('../services/userService');

async function fetchAllUsers(req, res) {
  try {
    const users = await userService.getAllUsersFromDB();
    return res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch users',
      error: error.message,
    });
  }
}

async function createUser(req, res) {
  try {
    const { username, email, phone, password, profile_photo_key, referred_by } = req.body;

    // Basic validation
    if (!username || !email || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: 'username, email, phone, and password are required',
      });
    }

    const newUser = await userService.createUserInDB({
      username,
      email,
      phone,
      password,
      profile_photo_key,
      referred_by,
    });

    return res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: newUser,
    });
  } catch (error) {
    console.error('Error creating user:', error);

    // Handle duplicate email / username / phone
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        success: false,
        message: 'User with this email, username, or phone already exists',
      });
    }

    return res.status(500).json({
      success: false,
      message: 'Failed to create user',
      error: error.message,
    });
  }
}

async function sendVerificationOTP(req, res) {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'email is required',
      });
    }

    const result = await userService.sendVerificationOTPInDB(email);
    return res.status(200).json({
      success: true,
      message: 'Verification OTP sent to your email',
      data: result,
    });
  } catch (error) {
    console.error('Error sending verification OTP:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Failed to send verification OTP',
    });
  }
}

async function verifyEmail(req, res) {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: 'email and otp are required',
      });
    }

    const result = await userService.verifyEmailOTPInDB(email, otp);
    return res.status(200).json({
      success: true,
      message: 'Email verified successfully',
      data: result,
    });
  } catch (error) {
    console.error('Error verifying email:', error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Failed to verify email',
    });
  }
}

module.exports = {
  fetchAllUsers,
  createUser,
  sendVerificationOTP,
  verifyEmail,
};