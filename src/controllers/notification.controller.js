const notificationService = require('../services/notification.service');

const getNotifications = async (req, res, next) => {
    try {
        const { category } = req.query;
        const filters = category ? { category } : {};
        const notifications = await notificationService.getNotifications(req.user._id, filters);
        res.status(200).json({ success: true, data: notifications });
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

module.exports = {
    getNotifications,
    markAsRead,
    markAllAsRead,
    getSettings,
    updateSettings
};
