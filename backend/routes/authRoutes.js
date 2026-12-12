const express = require('express');
const { body } = require('express-validator');
const { register, login, getMe, updateProfile, changePassword, verifyPin, changePin } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.post('/register', [
  body('name').trim().notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
], register);

router.post('/login', [
  body('email').isEmail().withMessage('Valid email is required'),
  body('password').notEmpty().withMessage('Password is required'),
], login);

router.post('/pin/verify', [
  body('pin').isString().matches(/^\d{4}$/).withMessage('PIN must be 4 digits'),
], verifyPin);

router.put('/pin/change', protect, changePin);

router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/password', protect, changePassword);

module.exports = router;
