const Notification = require('../models/Notification');
const NotificationSettings = require('../models/NotificationSettings');

const getNotifications = async (userId, filters = {}) => {
    return await Notification.find({ userId, ...filters }).sort({ createdAt: -1 });
};

const markAsRead = async (notificationId, userId) => {
    return await Notification.findOneAndUpdate(
        { _id: notificationId, userId },
        { isRead: true },
        { new: true }
    );
};

const markAllAsRead = async (userId) => {
    return await Notification.updateMany({ userId, isRead: false }, { isRead: true });
};

const getSettings = async (userId) => {
    let settings = await NotificationSettings.findOne({ userId });
    if (!settings) {
        settings = new NotificationSettings({ userId });
        await settings.save();
    }
    return settings;
};

const updateSettings = async (userId, updateData) => {
    return await NotificationSettings.findOneAndUpdate(
        { userId },
        updateData,
        { new: true, upsert: true }
    );
};

module.exports = {
    getNotifications,
    markAsRead,
    markAllAsRead,
    getSettings,
    updateSettings
};
