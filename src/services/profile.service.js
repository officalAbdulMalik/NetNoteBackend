const User = require('../models/User');
const FamilyMember = require('../models/FamilyMember');
const Log = require('../models/Log');
const dashboardService = require('./dashboard.service');

const MS_PER_DAY = 24 * 60 * 60 * 1000;

const toPlainObject = (doc) => {
    if (!doc) return null;
    return typeof doc.toObject === 'function' ? doc.toObject() : doc;
};

const getAgeInMonths = (dateOfBirth) => {
    if (!dateOfBirth) return null;

    const dob = new Date(dateOfBirth);
    const now = new Date();
    let months = (now.getFullYear() - dob.getFullYear()) * 12 + (now.getMonth() - dob.getMonth());

    if (now.getDate() < dob.getDate()) {
        months -= 1;
    }

    return Math.max(months, 0);
};

const formatAge = (dateOfBirth) => {
    const months = getAgeInMonths(dateOfBirth);
    if (months === null) return null;
    if (months < 1) return 'Less than 1 month';
    return `${months} ${months === 1 ? 'month' : 'months'}`;
};

const formatLastLogged = (loggedAt) => {
    if (!loggedAt) return 'No logs yet';

    const diffMs = Date.now() - new Date(loggedAt).getTime();
    const diffMinutes = Math.max(0, Math.floor(diffMs / (60 * 1000)));

    if (diffMinutes < 1) return 'Just now';
    if (diffMinutes < 60) return `${diffMinutes}m ago`;

    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours}h ago`;

    const diffDays = Math.floor(diffMs / MS_PER_DAY);
    if (diffDays < 7) return `${diffDays}d ago`;

    return new Date(loggedAt).toISOString();
};

const getMembershipsWithChildren = async (userId) => {
    return FamilyMember.find({ userId, isActive: true }).populate('childId');
};

const getProfileSummary = async (userId) => {
    const startedAt = Date.now();
    console.log('[profile] getProfileSummary started', { userId });

    const user = await User.findById(userId).select('-passwordHash');
    if (!user) {
        const error = new Error('User not found');
        error.status = 404;
        error.code = 'USER_NOT_FOUND';
        throw error;
    }

    const memberships = await getMembershipsWithChildren(userId);
    const children = memberships
        .map((membership) => ({
            membership: toPlainObject(membership),
            child: toPlainObject(membership.childId)
        }))
        .filter(({ child }) => child);

    const childIds = children.map(({ child }) => child._id);
    console.log('[profile] memberships loaded', {
        userId,
        childCount: childIds.length
    });

    const [caregivers, totalLogs, lastLogs] = childIds.length
        ? await Promise.all([
            FamilyMember.find({
                childId: { $in: childIds },
                userId: { $ne: userId },
                isActive: true
            }).select('userId'),
            Log.countDocuments({ childId: { $in: childIds } }),
            Promise.all(childIds.map((childId) => (
                Log.findOne({ childId }).sort({ loggedAt: -1 }).select('loggedAt').lean()
            )))
        ])
        : [[], 0, []];

    const latestLogByChildId = new Map();
    childIds.forEach((childId, index) => {
        latestLogByChildId.set(String(childId), lastLogs[index] || null);
    });

    const babies = children.map(({ child, membership }) => {
        const lastLog = latestLogByChildId.get(String(child._id));
        return {
            id: child._id,
            name: child.name,
            initial: child.name ? child.name.charAt(0).toUpperCase() : '',
            photoUrl: child.photoUrl || null,
            gender: child.gender || null,
            dateOfBirth: child.dateOfBirth,
            ageInMonths: getAgeInMonths(child.dateOfBirth),
            ageLabel: formatAge(child.dateOfBirth),
            lastLoggedAt: lastLog?.loggedAt || null,
            lastLoggedLabel: formatLastLogged(lastLog?.loggedAt),
            role: membership.role
        };
    });

    const activeBaby = babies.find((baby) => String(baby.id) === String(user.activeChildId)) || babies[0] || null;
    const caregiverCount = new Set(caregivers.map((caregiver) => String(caregiver.userId))).size;
    console.log('[profile] aggregate summary ready', {
        userId,
        activeBabyId: activeBaby?.id || null,
        caregiverCount,
        totalLogs,
        elapsedMs: Date.now() - startedAt
    });

    const homeSummaryStartedAt = Date.now();
    const homeSummary = activeBaby
        ? await dashboardService.getDashboardSummary(activeBaby.id, userId)
        : null;
    console.log('[profile] homeSummary ready', {
        userId,
        activeBabyId: activeBaby?.id || null,
        hasHomeSummary: Boolean(homeSummary),
        elapsedMs: Date.now() - homeSummaryStartedAt
    });

    const response = {
        user: {
            id: user._id,
            fullName: user.fullName || '',
            email: user.email,
            avatarUrl: user.avatarUrl || null,
            isPremium: Boolean(user.isPremium),
            membershipLabel: user.isPremium ? 'Premium Member' : 'Free Member'
        },
        stats: {
            children: babies.length,
            caregivers: caregiverCount,
            logs: totalLogs
        },
        activeBaby,
        homeSummary,
        babies
    };

    console.log('[profile] getProfileSummary finished', {
        userId,
        totalElapsedMs: Date.now() - startedAt
    });

    return response;
};

const setActiveChild = async (userId, childId) => {
    const member = await FamilyMember.findOne({ userId, childId, isActive: true });
    if (!member) {
        const error = new Error('Child not found or access denied');
        error.status = 404;
        error.code = 'CHILD_NOT_FOUND';
        throw error;
    }

    const user = await User.findByIdAndUpdate(
        userId,
        { activeChildId: childId, updatedAt: Date.now() },
        { new: true, runValidators: true }
    ).select('-passwordHash');

    if (!user) {
        const error = new Error('User not found');
        error.status = 404;
        error.code = 'USER_NOT_FOUND';
        throw error;
    }

    return user;
};

module.exports = {
    getProfileSummary,
    setActiveChild,
    getAgeInMonths,
    formatAge,
    formatLastLogged
};
