const Notification = require('../models/Notification');
const NotificationSettings = require('../models/NotificationSettings');
const Child = require('../models/Child');
const FamilyMember = require('../models/FamilyMember');
const User = require('../models/User');
const pushService = require('./push.service');
const { getDisplayName } = require('../utils/displayName');

const CATEGORY_CONFIG = {
    vaccine: {
        key: 'vaccines',
        label: 'Vaccines',
        icon: 'vaccine',
        accentColor: '#F28AA5'
    },
    aiFlag: {
        key: 'ai_flags',
        label: 'AI flags',
        icon: 'sparkles',
        accentColor: '#8B5CF6'
    },
    caregiverActivity: {
        key: 'caregivers',
        label: 'Caregivers',
        icon: 'caregivers',
        accentColor: '#8BCF9B'
    },
    milestone: {
        key: 'milestones',
        label: 'Milestones',
        icon: 'trophy',
        accentColor: '#75C7C3'
    },
    appointment: {
        key: 'appointments',
        label: 'Appointments',
        icon: 'calendar',
        accentColor: '#F59E0B'
    },
    system: {
        key: 'system',
        label: 'System',
        icon: 'bell',
        accentColor: '#6B7280'
    }
};

const CATEGORY_ALIASES = {
    all: null,
    vaccine: 'vaccine',
    vaccines: 'vaccine',
    aiFlag: 'aiFlag',
    ai_flag: 'aiFlag',
    ai_flags: 'aiFlag',
    caregiver: 'caregiverActivity',
    caregivers: 'caregiverActivity',
    caregiverActivity: 'caregiverActivity',
    milestone: 'milestone',
    milestones: 'milestone',
    appointment: 'appointment',
    appointments: 'appointment',
    system: 'system'
};

const FEED_FILTERS = [
    { key: 'all', label: 'All', category: null },
    { key: 'vaccines', label: 'Vaccines', category: 'vaccine' },
    { key: 'ai_flags', label: 'AI flags', category: 'aiFlag' },
    { key: 'caregivers', label: 'Caregivers', category: 'caregiverActivity' },
    { key: 'milestones', label: 'Milestones', category: 'milestone' },
    { key: 'appointments', label: 'Appointments', category: 'appointment' }
];

const FEED_LIMIT_DEFAULT = 20;
const FEED_LIMIT_MAX = 100;

const formatTimeLabel = (date) => new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit'
}).format(date);

const formatDateHeading = (date) => new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric'
}).format(date).toUpperCase();

const normalizeCategory = (rawCategory) => {
    if (!rawCategory) return null;
    return CATEGORY_ALIASES[rawCategory] || null;
};

const parseBoolean = (value) => {
    if (typeof value === 'boolean') return value;
    if (typeof value !== 'string') return false;
    return value.toLowerCase() === 'true';
};

const normalizeLimit = (value) => {
    const parsed = Number.parseInt(value, 10);
    if (Number.isNaN(parsed) || parsed <= 0) {
        return FEED_LIMIT_DEFAULT;
    }
    return Math.min(parsed, FEED_LIMIT_MAX);
};

const buildNotificationMatch = (userId, filters = {}) => {
    const match = { userId };
    const normalizedCategory = normalizeCategory(filters.category);

    if (normalizedCategory) {
        match.category = normalizedCategory;
    }

    if (filters.childId) {
        match.childId = filters.childId;
    }

    if (parseBoolean(filters.unreadOnly)) {
        match.isRead = false;
    }

    if (filters.cursor) {
        const cursorDate = new Date(filters.cursor);
        if (!Number.isNaN(cursorDate.getTime())) {
            match.createdAt = { $lt: cursorDate };
        }
    }

    return match;
};

const getDayMeta = (date) => {
    const target = new Date(date);
    const now = new Date();

    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfTomorrow = new Date(startOfToday);
    startOfTomorrow.setDate(startOfTomorrow.getDate() + 1);
    const startOfYesterday = new Date(startOfToday);
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);

    let label = formatDateHeading(target);
    if (target >= startOfToday && target < startOfTomorrow) {
        label = 'TODAY';
    } else if (target >= startOfYesterday && target < startOfToday) {
        label = 'YESTERDAY';
    }

    return {
        key: target.toISOString().slice(0, 10),
        label
    };
};

const mapNotificationItem = (notification, childMap) => {
    const categoryMeta = CATEGORY_CONFIG[notification.category] || CATEGORY_CONFIG.system;
    const createdAt = new Date(notification.createdAt);
    const child = notification.childId ? childMap.get(String(notification.childId)) : null;
    const day = getDayMeta(createdAt);

    return {
        id: notification._id,
        category: notification.category,
        categoryKey: categoryMeta.key,
        categoryLabel: categoryMeta.label,
        icon: categoryMeta.icon,
        accentColor: categoryMeta.accentColor,
        title: notification.title,
        subtitle: notification.subtitle || '',
        isRead: notification.isRead,
        createdAt: createdAt.toISOString(),
        timeLabel: formatTimeLabel(createdAt),
        dayKey: day.key,
        dayLabel: day.label,
        child: child ? {
            id: child._id,
            name: child.name,
            photoUrl: child.photoUrl || null
        } : null,
        actions: (notification.actions || []).map((action) => ({
            label: action.label,
            actionType: action.actionType,
            payload: action.payload || {}
        }))
    };
};

const buildFeedSections = (items) => {
    const sectionMap = new Map();

    for (const item of items) {
        if (!sectionMap.has(item.dayKey)) {
            sectionMap.set(item.dayKey, {
                dateKey: item.dayKey,
                label: item.dayLabel,
                items: []
            });
        }

        sectionMap.get(item.dayKey).items.push(item);
    }

    return Array.from(sectionMap.values());
};

const getFeedCounts = async (userId, filters = {}) => {
    const baseMatch = { userId };
    if (filters.childId) {
        baseMatch.childId = filters.childId;
    }

    const grouped = await Notification.aggregate([
        { $match: baseMatch },
        {
            $group: {
                _id: '$category',
                total: { $sum: 1 },
                unread: {
                    $sum: {
                        $cond: [{ $eq: ['$isRead', false] }, 1, 0]
                    }
                }
            }
        }
    ]);

    const countsByCategory = grouped.reduce((acc, item) => {
        acc[item._id] = {
            total: item.total,
            unread: item.unread
        };
        return acc;
    }, {});

    const totals = grouped.reduce((acc, item) => {
        acc.total += item.total;
        acc.unread += item.unread;
        return acc;
    }, { total: 0, unread: 0 });

    return {
        total: totals.total,
        unread: totals.unread,
        byCategory: countsByCategory
    };
};

const getNotifications = async (userId, filters = {}) => {
    return await Notification.find(buildNotificationMatch(userId, filters))
        .sort({ createdAt: -1 })
        .limit(normalizeLimit(filters.limit));
};

const getNotificationFeed = async (userId, filters = {}) => {
    const match = buildNotificationMatch(userId, filters);
    const limit = normalizeLimit(filters.limit);

    const notifications = await Notification.find(match)
        .sort({ createdAt: -1 })
        .limit(limit + 1);

    const hasMore = notifications.length > limit;
    const currentPage = hasMore ? notifications.slice(0, limit) : notifications;

    const childIds = [...new Set(currentPage.map((item) => item.childId).filter(Boolean))];
    const children = childIds.length
        ? await Child.find({ _id: { $in: childIds } }).select('_id name photoUrl')
        : [];
    const childMap = new Map(children.map((child) => [String(child._id), child]));

    const items = currentPage.map((notification) => mapNotificationItem(notification, childMap));
    const counts = await getFeedCounts(userId, filters);

    const filtersMeta = FEED_FILTERS.map((filter) => {
        if (!filter.category) {
            return {
                key: filter.key,
                label: filter.label,
                totalCount: counts.total,
                unreadCount: counts.unread
            };
        }

        const categoryCounts = counts.byCategory[filter.category] || { total: 0, unread: 0 };
        return {
            key: filter.key,
            label: filter.label,
            totalCount: categoryCounts.total,
            unreadCount: categoryCounts.unread
        };
    });

    return {
        summary: {
            totalCount: counts.total,
            unreadCount: counts.unread
        },
        filters: filtersMeta,
        items,
        sections: buildFeedSections(items),
        pagination: {
            limit,
            hasMore,
            nextCursor: hasMore ? currentPage[currentPage.length - 1].createdAt.toISOString() : null
        }
    };
};

const getUnreadCount = async (userId, filters = {}) => {
    const counts = await getFeedCounts(userId, filters);
    return {
        totalUnread: counts.unread,
        byCategory: Object.entries(counts.byCategory).reduce((acc, [category, value]) => {
            acc[category] = value.unread;
            return acc;
        }, {})
    };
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

// Resolve a dot-path (e.g. 'caregiverActivity.logEntry') in a settings doc.
// Missing settings or missing key default to enabled (true).
const isSettingEnabled = (settings, path) => {
    if (!path) return true;
    if (!settings) return true;
    const obj = typeof settings.toObject === 'function' ? settings.toObject() : settings;
    const value = path.split('.').reduce((node, key) => (node == null ? undefined : node[key]), obj);
    return value !== false;
};

/**
 * Fan-out a notification (in-app record + push) to every active caregiver of a
 * child plus the child's owner. By default EVERY caregiver is notified,
 * including the actor who triggered the event (so all of their devices ping).
 * Pass `excludeActor: true` to skip the actor.
 * Honors each recipient's NotificationSettings and prunes dead push tokens.
 *
 * Best-effort: errors are logged, never thrown, so the triggering write is safe.
 *
 * @param {Object} opts
 * @param {string|ObjectId} opts.childId
 * @param {string|ObjectId} [opts.actorUserId]  user who performed the action (used for the message text)
 * @param {boolean} [opts.excludeActor=false]   when true, do NOT notify the actor
 * @param {string} opts.category                Notification category enum value
 * @param {string} [opts.settingPath]           dot-path in NotificationSettings to honor
 * @param {Function} opts.content               ({ actorName, childName }) => ({ title, subtitle, actions, data })
 */
const notifyCaregivers = async ({ childId, actorUserId, excludeActor = false, category, settingPath, content }) => {
    if (!childId || typeof content !== 'function') return { notified: 0 };

    const child = await Child.findById(childId).select('name createdBy');
    if (!child) return { notified: 0 };

    const members = await FamilyMember.find({ childId, isActive: true }).select('userId');
    const recipientIds = new Set(members.map((m) => String(m.userId)));
    if (child.createdBy) recipientIds.add(String(child.createdBy));
    // Always notify the actor (creator) themselves, regardless of whether they're
    // a registered family member or the child's owner — unless explicitly excluded.
    if (actorUserId && !excludeActor) recipientIds.add(String(actorUserId));
    if (excludeActor && actorUserId) recipientIds.delete(String(actorUserId));
    if (!recipientIds.size) return { notified: 0 };

    let actorName = 'A caregiver';
    if (actorUserId) {
        const actor = await User.findById(actorUserId).select('fullName email');
        actorName = getDisplayName(actor, 'A caregiver');
    }

    const built = content({ actorName, childName: child.name }) || {};
    const { title, subtitle = '', actions = [], data = {} } = built;
    if (!title) return { notified: 0 };

    const ids = [...recipientIds];
    const settingsList = await NotificationSettings.find({ userId: { $in: ids } });
    const settingsByUser = new Map(settingsList.map((s) => [String(s.userId), s]));
    const targetIds = ids.filter((id) => isSettingEnabled(settingsByUser.get(id), settingPath));
    if (!targetIds.length) return { notified: 0 };

    await Notification.insertMany(
        targetIds.map((userId) => ({ userId, childId, category, title, subtitle, actions }))
    );

    await Promise.all(
        targetIds.map((userId) =>
            pushService
                .sendToUser(userId, { title, body: subtitle, data })
                .catch((err) => console.error('Failed to push to caregiver:', err?.message || err))
        )
    );

    return { notified: targetIds.length };
};

module.exports = {
    getNotifications,
    getNotificationFeed,
    getUnreadCount,
    markAsRead,
    markAllAsRead,
    getSettings,
    updateSettings,
    notifyCaregivers
};
