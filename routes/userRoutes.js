const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');

// GET /api/users
router.get('/', userController.fetchAllUsers);

// POST /api/users
router.post('/createUser', userController.createUser);

// POST /api/users/send-verification-otp
router.post('/send-verification-otp', userController.sendVerificationOTP);

// POST /api/users/verify-email
router.post('/verify-email', userController.verifyEmail);

module.exports = router;