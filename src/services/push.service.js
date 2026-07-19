/**
 * Push notification service (Firebase Cloud Messaging).
 *
 * Fails soft everywhere: if Firebase isn't configured, or a send errors, callers
 * are never broken — push is a best-effort delivery on top of in-app notifications.
 */
const { getMessaging } = require('../config/firebase');
const User = require('../models/User');

/** Whether Firebase Admin credentials were found and initialized successfully. */
const isConfigured = () => Boolean(getMessaging());

// FCM data payload values must all be strings.
const stringifyData = (data = {}) =>
    Object.entries(data).reduce((acc, [key, value]) => {
        if (value === undefined || value === null) return acc;
        acc[key] = typeof value === 'string' ? value : JSON.stringify(value);
        return acc;
    }, {});

/**
 * Send a push to an explicit list of device tokens.
 * Returns { successCount, failureCount, invalidTokens }.
 */
const sendToTokens = async (tokens, { title, body, data = {} } = {}) => {
    const messaging = getMessaging();
    const validTokens = (tokens || []).filter(Boolean);

    if (!messaging || !validTokens.length) {
        return { successCount: 0, failureCount: 0, invalidTokens: [] };
    }

    const message = {
        tokens: validTokens,
        notification: { title, body },
        data: stringifyData(data),
        android: { priority: 'high' },
        apns: {
            payload: { aps: { sound: 'default' } }
        }
    };

    try {
        const response = await messaging.sendEachForMulticast(message);
        const invalidTokens = [];

        response.responses.forEach((res, idx) => {
            if (!res.success) {
                const code = res.error?.code || '';
                // These codes mean the token is permanently invalid — prune it.
                if (
                    code === 'messaging/registration-token-not-registered' ||
                    code === 'messaging/invalid-registration-token' ||
                    code === 'messaging/invalid-argument'
                ) {
                    invalidTokens.push(validTokens[idx]);
                }
            }
        });

        return {
            successCount: response.successCount,
            failureCount: response.failureCount,
            invalidTokens
        };
    } catch (err) {
        console.error('Push send failed:', err?.message || err);
        return { successCount: 0, failureCount: validTokens.length, invalidTokens: [] };
    }
};

/**
 * Send a push to all of a user's registered devices, pruning dead tokens.
 */
const sendToUser = async (userId, payload) => {
    const messaging = getMessaging();
    if (!messaging) return { successCount: 0, failureCount: 0 };

    const user = await User.findById(userId).select('fcmTokens');
    if (!user || !user.fcmTokens?.length) {
        return { successCount: 0, failureCount: 0 };
    }

    const result = await sendToTokens(user.fcmTokens, payload);

    if (result.invalidTokens.length) {
        await User.updateOne(
            { _id: userId },
            { $pull: { fcmTokens: { $in: result.invalidTokens } } }
        );
    }

    return result;
};

/** Register a device token on a user (idempotent). */
const registerToken = async (userId, token) => {
    if (!token) return;
    await User.updateOne({ _id: userId }, { $addToSet: { fcmTokens: token } });
};

/** Remove a device token (e.g. on logout). */
const unregisterToken = async (userId, token) => {
    if (!token) return;
    await User.updateOne({ _id: userId }, { $pull: { fcmTokens: token } });
};

module.exports = {
    sendToTokens,
    sendToUser,
    registerToken,
    unregisterToken,
    isConfigured
};
