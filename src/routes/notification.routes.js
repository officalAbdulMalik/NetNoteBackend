const express = require('express');
const { query, body } = require('express-validator');
const notificationController = require('../controllers/notification.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

const notificationFeedValidators = [
    query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100'),
    query('cursor').optional().isISO8601().withMessage('cursor must be a valid ISO date'),
    query('unreadOnly').optional().isBoolean().withMessage('unreadOnly must be true or false'),
    query('category').optional().isString().trim(),
    query('childId').optional().isString().trim()
];

router.get('/settings', notificationController.getSettings);
router.put('/settings', notificationController.updateSettings);
router.get('/feed', notificationFeedValidators, validate, notificationController.getNotificationFeed);
router.get('/unread-count', [
    query('childId').optional().isString().trim()
], validate, notificationController.getUnreadCount);
router.get('/', notificationFeedValidators, validate, notificationController.getNotifications);
router.patch('/mark-all-read', notificationController.markAllAsRead);
router.patch('/:id/read', notificationController.markAsRead);

const deviceTokenValidators = [
    body('token').isString().trim().notEmpty().withMessage('token is required')
];

router.post('/device-token', deviceTokenValidators, validate, notificationController.registerDeviceToken);
router.delete('/device-token', deviceTokenValidators, validate, notificationController.unregisterDeviceToken);

// Test push delivery (auth required). Optional ?token=<fcmToken> targets one device.
router.get('/check', notificationController.checkPush);

module.exports = router;
