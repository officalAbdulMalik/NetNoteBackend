const express = require('express');
const { body } = require('express-validator');
const rateLimit = require('express-rate-limit');
const authController = require('../controllers/auth.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { singleImage } = require('../middleware/upload');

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
    body('phone').optional().isMobilePhone().withMessage('Please provide a valid phone number'),
    body('language').optional().trim(),
    body('avatarUrl').optional().trim()
], validate, authController.updateMe);

router.get('/onboarding-status', protect, authController.getOnboardingStatus);

// Profile stats: children / caregiver / logs counts
router.get('/me/stats', protect, authController.getStats);

// Profile picture upload (multipart/form-data, field name: "avatar")
router.post('/me/avatar', protect, singleImage('avatar'), authController.uploadAvatar);

// Change email (requires current password for email accounts)
router.patch('/me/email', protect, [
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('currentPassword').optional()
], validate, authController.changeEmail);

// Change password (requires current password for email accounts; social-only
// accounts may set a password for the first time without one)
router.patch('/me/password', protect, [
    body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters long'),
    body('currentPassword').optional()
], validate, authController.changePassword);

// Data export & account deletion
router.get('/me/export', protect, authController.exportData);
router.delete('/me', protect, [
    body('reason').optional().isIn([
        'not_useful', 'too_complicated', 'missing_features',
        'privacy_concerns', 'switched_app', 'no_longer_needed', 'other'
    ]).withMessage('Invalid deletion reason'),
    body('details').optional().isString().isLength({ max: 1000 })
        .withMessage('Details must be 1000 characters or fewer')
], validate, authController.deleteAccount);

// Password reset
router.post('/forgot-password', authLimiter, [
    body('email').isEmail().withMessage('Please provide a valid email')
], validate, authController.forgotPassword);

router.post('/reset-password', authLimiter, [
    body('token').notEmpty().withMessage('Token is required'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters long')
], validate, authController.resetPassword);

// Social login / registration (Google / Apple).
// OAuth happens on the client; the client sends the provider idToken (verified
// server-side) plus any extra profile fields it collected (phone, photo, name).
router.post('/social', authLimiter, [
    body('provider').isIn(['google', 'apple']).withMessage('Invalid provider'),
    body('idToken').notEmpty().withMessage('idToken is required'),
    body('fullName').optional().trim(),
    body('phone').optional().isMobilePhone().withMessage('Please provide a valid phone number'),
    body('avatarUrl').optional().trim()
], validate, authController.socialLogin);

module.exports = router;
