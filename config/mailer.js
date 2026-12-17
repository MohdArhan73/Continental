const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_APP_PASSWORD,
  },
});

async function sendOTPEmail(toEmail, otp) {
  const mailOptions = {
    from: `"Continental" <${process.env.SMTP_USER}>`,
    to: toEmail,
    subject: 'Verify your Continental email address',
    text: `Your verification OTP is ${otp}. It is valid for 10 minutes.`,
    html: `
      <div style="font-family: Arial, sans-serif; padding: 16px;">
        <h2>Verify your email</h2>
        <p>Use the following OTP to verify your Continental account:</p>
        <h1 style="letter-spacing: 6px; color: #222;">${otp}</h1>
        <p>This code expires in <strong>10 minutes</strong>.</p>
      </div>
    `,
  };

  return transporter.sendMail(mailOptions);
}

module.exports = { transporter, sendOTPEmail };