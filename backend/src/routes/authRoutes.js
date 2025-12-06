const express = require('express');
const router = express.Router();
const { signup, checkEmail, healthCheck } = require('../controllers/authController');

// Health check
router.get('/health', healthCheck);

// Check email availability
router.get('/check-email', checkEmail);

// Signup route
router.post('/signup', signup);

module.exports = router;