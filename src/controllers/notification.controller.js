const notificationService = require('../services/notification.service');
const pushService = require('../services/push.service');

const getNotifications = async (req, res, next) => {
    try {
        const { category, childId, unreadOnly, cursor, limit } = req.query;
        const filters = { category, childId, unreadOnly, cursor, limit };
        const notifications = await notificationService.getNotifications(req.user._id, filters);
        res.status(200).json({ success: true, data: notifications });
    } catch (error) {
        next(error);
    }
};

const getNotificationFeed = async (req, res, next) => {
    try {
        const { category, childId, unreadOnly, cursor, limit } = req.query;
        const feed = await notificationService.getNotificationFeed(req.user._id, {
            category,
            childId,
            unreadOnly,
            cursor,
            limit
        });

        res.status(200).json({
            success: true,
            data: feed
        });
    } catch (error) {
        next(error);
    }
};

const getUnreadCount = async (req, res, next) => {
    try {
        const { childId } = req.query;
        const counts = await notificationService.getUnreadCount(req.user._id, { childId });
        res.status(200).json({
            success: true,
            data: counts
        });
    } catch (error) {
        next(error);
    }
};

const markAsRead = async (req, res, next) => {
    try {
        const notification = await notificationService.markAsRead(req.params.id, req.user._id);
        if (!notification) {
            return res.status(404).json({ success: false, error: 'Notification not found' });
        }
        res.status(200).json({ success: true, data: notification });
    } catch (error) {
        next(error);
    }
};

const markAllAsRead = async (req, res, next) => {
    try {
        await notificationService.markAllAsRead(req.user._id);
        res.status(200).json({ success: true, message: 'All notifications marked as read' });
    } catch (error) {
        next(error);
    }
};

const getSettings = async (req, res, next) => {
    try {
        const settings = await notificationService.getSettings(req.user._id);
        res.status(200).json({ success: true, data: settings });
    } catch (error) {
        next(error);
    }
};

const updateSettings = async (req, res, next) => {
    try {
        const settings = await notificationService.updateSettings(req.user._id, req.body);
        res.status(200).json({ success: true, data: settings });
    } catch (error) {
        next(error);
    }
};

const registerDeviceToken = async (req, res, next) => {
    try {
        const { token } = req.body;
        await pushService.registerToken(req.user._id, token);
        res.status(200).json({ success: true, message: 'Device token registered' });
    } catch (error) {
        next(error);
    }
};

const unregisterDeviceToken = async (req, res, next) => {
    try {
        const { token } = req.body;
        await pushService.unregisterToken(req.user._id, token);
        res.status(200).json({ success: true, message: 'Device token removed' });
    } catch (error) {
        next(error);
    }
};

// Test endpoint: fire a sample push to verify FCM is wired up correctly.
// GET /api/notifications/check            -> sends to the logged-in user's stored tokens
// GET /api/notifications/check?token=XXX  -> sends to that one device token directly
const checkPush = async (req, res, next) => {
    try {
        if (!pushService.isConfigured()) {
            return res.status(200).json({
                success: true,
                data: {
                    target: null,
                    sent: 0,
                    failed: 0,
                    firebaseConfigured: false,
                    hint: 'Firebase Admin is not configured on this server (no FIREBASE_SERVICE_ACCOUNT / '
                        + 'FIREBASE_SERVICE_ACCOUNT_BASE64 / GOOGLE_APPLICATION_CREDENTIALS found), so all '
                        + 'push sends are silently no-ops. This is almost always why push works locally '
                        + '(picked up from a local service-account JSON file) but not in production.'
                }
            });
        }

        const { token } = req.query;
        const payload = {
            title: '🔔 Test notification',
            body: `Push is working! Sent at ${new Date().toLocaleTimeString()}`,
            data: { type: 'test' }
        };

        let result;
        let target;
        if (token) {
            result = await pushService.sendToTokens([token], payload);
            target = 'query token';
        } else {
            result = await pushService.sendToUser(req.user._id, payload);
            target = 'registered devices';
        }

        res.status(200).json({
            success: true,
            data: {
                target,
                sent: result.successCount,
                failed: result.failureCount,
                firebaseConfigured: true,
                ...(result.invalidTokens?.length ? { prunedInvalidTokens: result.invalidTokens.length } : {}),
                hint: result.successCount === 0
                    ? 'No push delivered. Register a device token via POST /api/notifications/device-token, or pass ?token=<fcmToken>.'
                    : undefined
            }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getNotifications,
    getNotificationFeed,
    getUnreadCount,
    markAsRead,
    markAllAsRead,
    getSettings,
    updateSettings,
    registerDeviceToken,
    unregisterDeviceToken,
    checkPush
};
