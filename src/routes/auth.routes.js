const express = require('express');
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    message: {
        success: false,
        error: 'Too many requests, please try again after 15 minutes',
        code: 'TOO_MANY_REQUESTS'
    }
});

router.post('/signup', authLimiter, [
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters long'),
    body('fullName').trim()
], validate, authController.signup);


router.post('/signin', authLimiter, [
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('password').notEmpty().withMessage('Password is required')
], validate, authController.signin);

router.post('/login', authLimiter, [
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('password').notEmpty().withMessage('Password is required')
], validate, authController.signin);

router.post('/signout', protect, authController.signout);

router.get('/me', protect, authController.getMe);

router.patch('/me', protect, [
    body('fullName').optional().trim(),
    body('phone').optional().isMobilePhone().withMessage('Please provide a valid phone number')
], validate, authController.updateMe);

router.get('/onboarding-status', protect, authController.getOnboardingStatus);

module.exports = router;
