const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { OAuth2Client } = require('google-auth-library');
const appleSignin = require('apple-signin-auth');
const env = require('../config/env');
const User = require('../models/User');
const emailService = require('./email.service');

const googleClient = new OAuth2Client(env.googleClientId);

const httpError = (message, status, code) => {
    const error = new Error(message);
    error.status = status;
    error.code = code;
    return error;
};

const generateToken = (userId) => {
    return jwt.sign({ userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
};

const signUpWithEmail = async ({ email, password, fullName }) => {
    const normalizedEmail = email.toLowerCase().trim();
    const emailExists = await User.findOne({ email: normalizedEmail });
    if (emailExists) {
        const error = new Error('Email already exists');
        error.status = 409;
        error.code = 'EMAIL_EXISTS';
        throw error;
    }

    const user = await User.create({
        email: normalizedEmail,
        passwordHash: password,
        fullName
    });

    // If this email was already invited as a caregiver, assign those children
    // now so the user skips the "add a child" onboarding entirely.
    const invitesService = require('./invites.service');
    const autoJoinedChildren = await invitesService.autoAcceptInvitesForUser(user);

    const token = generateToken(user._id);
    const onboarding = await getOnboardingStatus(user._id);

    return { user, token, onboarding, hasChildren: onboarding.hasChildren, autoJoinedChildren };
};

const signInWithEmail = async ({ email, password }) => {
    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

    if (!user) {
        const error = new Error('No account found with this email');
        error.status = 404;
        error.code = 'USER_NOT_FOUND';
        throw error;
    }

    if (!(await user.comparePassword(password))) {
        const error = new Error('Incorrect password');
        error.status = 401;
        error.code = 'INVALID_PASSWORD';
        throw error;
    }

    const token = generateToken(user._id);
    const onboarding = await getOnboardingStatus(user._id);
    return { user, token, onboarding, hasChildren: onboarding.hasChildren };
};

const updateProfile = async (userId, updates) => {
    const user = await User.findByIdAndUpdate(userId, updates, {
        new: true,
        runValidators: true
    }).select('-passwordHash');

    if (!user) {
        const error = new Error('User not found');
        error.status = 404;
        error.code = 'USER_NOT_FOUND';
        throw error;
    }

    return user;
};

const getOnboardingStatus = async (userId) => {
    const FamilyMember = require('../models/FamilyMember');
    const activeMemberships = await FamilyMember.countDocuments({ userId, isActive: true });
    const hasChildren = activeMemberships > 0;

    return {
        isComplete: hasChildren,
        hasChildren,
        step: hasChildren ? 'COMPLETED' : 'ADD_CHILD'
    };
};

const getProfileStats = async (userId) => {
    const Child = require('../models/Child');
    const FamilyMember = require('../models/FamilyMember');
    const Log = require('../models/Log');

    // Children the user owns or is a member of
    const memberships = await FamilyMember.find({ userId, isActive: true }).select('childId');
    const childIds = memberships.map(m => m.childId);

    // Distinct co-caregivers across those children (excluding the user themselves)
    const caregiverDocs = await FamilyMember.find({
        childId: { $in: childIds },
        userId: { $ne: userId },
        isActive: true
    }).distinct('userId');

    const logsCount = childIds.length
        ? await Log.countDocuments({ childId: { $in: childIds } })
        : 0;

    return {
        childrenCount: childIds.length,
        caregiverCount: caregiverDocs.length,
        logsCount
    };
};

const changeEmail = async (userId, newEmail, currentPassword) => {
    const user = await User.findById(userId).select('+passwordHash');
    if (!user) throw httpError('User not found', 404, 'USER_NOT_FOUND');

    // Social-only accounts have no password to verify against
    if (user.passwordHash) {
        if (!currentPassword || !(await user.comparePassword(currentPassword))) {
            throw httpError('Current password is incorrect', 401, 'INVALID_CREDENTIALS');
        }
    }

    const normalized = newEmail.toLowerCase().trim();
    const exists = await User.findOne({ email: normalized, _id: { $ne: userId } });
    if (exists) throw httpError('Email already in use', 409, 'EMAIL_EXISTS');

    user.email = normalized;
    await user.save();

    const fresh = await User.findById(userId);
    return fresh;
};

const changePassword = async (userId, currentPassword, newPassword) => {
    const user = await User.findById(userId).select('+passwordHash');
    if (!user) throw httpError('User not found', 404, 'USER_NOT_FOUND');

    // Accounts created via email/password must verify their current password.
    // Social-only accounts (no passwordHash yet) are allowed to set one for the
    // first time without a current password.
    if (user.passwordHash) {
        if (!currentPassword || !(await user.comparePassword(currentPassword))) {
            throw httpError('Current password is incorrect', 401, 'INVALID_CREDENTIALS');
        }
        if (await user.comparePassword(newPassword)) {
            throw httpError('New password must be different from the current password', 400, 'SAME_PASSWORD');
        }
    }

    user.passwordHash = newPassword; // hashed by the pre-save hook
    await user.save();

    return User.findById(userId);
};

const exportData = async (userId) => {
    const Child = require('../models/Child');
    const FamilyMember = require('../models/FamilyMember');
    const Log = require('../models/Log');
    const Appointment = require('../models/Appointment');
    const VisitPrep = require('../models/VisitPrep');
    const Vaccine = require('../models/Vaccine');
    const ChildMilestone = require('../models/ChildMilestone');
    const HealthInsight = require('../models/HealthInsight');
    const WeeklyDigest = require('../models/WeeklyDigest');
    const Notification = require('../models/Notification');
    const NotificationSettings = require('../models/NotificationSettings');
    const CaregiverInvite = require('../models/CaregiverInvite');

    const user = await User.findById(userId);
    if (!user) throw httpError('User not found', 404, 'USER_NOT_FOUND');

    const memberships = await FamilyMember.find({ userId, isActive: true });
    const childIds = memberships.map(m => m.childId);

    const [
        children, logs, appointments, visitPreps, vaccines,
        childMilestones, healthInsights, weeklyDigests,
        notifications, notificationSettings, sentInvites
    ] = await Promise.all([
        Child.find({ _id: { $in: childIds } }),
        Log.find({ childId: { $in: childIds } }),
        Appointment.find({ childId: { $in: childIds } }),
        VisitPrep.find({ childId: { $in: childIds } }),
        Vaccine.find({ childId: { $in: childIds } }),
        ChildMilestone.find({ childId: { $in: childIds } }),
        HealthInsight.find({ childId: { $in: childIds } }),
        WeeklyDigest.find({ childId: { $in: childIds } }),
        Notification.find({ userId }),
        NotificationSettings.findOne({ userId }),
        CaregiverInvite.find({ invitedBy: userId })
    ]);

    return {
        exportedAt: new Date().toISOString(),
        account: user,
        memberships,
        children,
        logs,
        appointments,
        visitPreps,
        vaccines,
        childMilestones,
        healthInsights,
        weeklyDigests,
        notifications,
        notificationSettings,
        sentInvites
    };
};

const deleteAccount = async (userId, feedback) => {
    const Child = require('../models/Child');
    const FamilyMember = require('../models/FamilyMember');
    const Log = require('../models/Log');
    const Appointment = require('../models/Appointment');
    const VisitPrep = require('../models/VisitPrep');
    const Vaccine = require('../models/Vaccine');
    const ChildMilestone = require('../models/ChildMilestone');
    const HealthInsight = require('../models/HealthInsight');
    const WeeklyDigest = require('../models/WeeklyDigest');
    const Notification = require('../models/Notification');
    const NotificationSettings = require('../models/NotificationSettings');
    const CaregiverInvite = require('../models/CaregiverInvite');

    const user = await User.findById(userId);
    if (!user) throw httpError('User not found', 404, 'USER_NOT_FOUND');

    // Record why the user is leaving before we remove their data. Best-effort:
    // a feedback write must never block the actual deletion.
    if (feedback && (feedback.reason || feedback.details)) {
        try {
            const AccountDeletionFeedback = require('../models/AccountDeletionFeedback');
            await AccountDeletionFeedback.create({
                userId,
                reason: feedback.reason,
                details: feedback.details
            });
        } catch (err) {
            console.error(`Failed to record deletion feedback: ${err.message}`);
        }
    }

    // Children solely owned by this user are fully removed along with their data.
    const ownedChildren = await Child.find({ createdBy: userId }).select('_id');
    const ownedChildIds = ownedChildren.map(c => c._id);

    if (ownedChildIds.length) {
        const childFilter = { childId: { $in: ownedChildIds } };
        const appts = await Appointment.find(childFilter).select('_id');
        const apptIds = appts.map(a => a._id);

        await Promise.all([
            Log.deleteMany(childFilter),
            Appointment.deleteMany(childFilter),
            VisitPrep.deleteMany({
                $or: [{ childId: { $in: ownedChildIds } }, { appointmentId: { $in: apptIds } }]
            }),
            Vaccine.deleteMany(childFilter),
            ChildMilestone.deleteMany(childFilter),
            HealthInsight.deleteMany(childFilter),
            WeeklyDigest.deleteMany(childFilter),
            Notification.deleteMany(childFilter),
            CaregiverInvite.deleteMany(childFilter),
            FamilyMember.deleteMany(childFilter),
            Child.deleteMany({ _id: { $in: ownedChildIds } })
        ]);
    }

    // Remove the user's own memberships, notifications and settings.
    await Promise.all([
        FamilyMember.deleteMany({ userId }),
        Notification.deleteMany({ userId }),
        NotificationSettings.deleteOne({ userId }),
        CaregiverInvite.deleteMany({ invitedBy: userId })
    ]);

    await User.deleteOne({ _id: userId });

    return { deleted: true };
};

const requestPasswordReset = async (email) => {
    const user = await User.findOne({ email: email.toLowerCase().trim() });

    // Always behave the same way to avoid leaking which emails exist.
    if (!user) {
        return { sent: true };
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const hashed = crypto.createHash('sha256').update(rawToken).digest('hex');

    user.passwordResetToken = hashed;
    user.passwordResetExpires = new Date(Date.now() + env.passwordResetExpiresMin * 60 * 1000);
    await user.save();

    await emailService.sendPasswordReset({
        to: user.email,
        name: user.fullName,
        token: rawToken,
        expiresMin: env.passwordResetExpiresMin
    });

    return { sent: true };
};

const resetPassword = async (rawToken, newPassword) => {
    const hashed = crypto.createHash('sha256').update(rawToken).digest('hex');

    const user = await User.findOne({
        passwordResetToken: hashed,
        passwordResetExpires: { $gt: new Date() }
    }).select('+passwordResetToken +passwordResetExpires');

    if (!user) {
        throw httpError('Reset token is invalid or has expired', 400, 'INVALID_RESET_TOKEN');
    }

    user.passwordHash = newPassword; // hashed by pre-save hook
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    const token = generateToken(user._id);
    return { user: await User.findById(user._id), token };
};

const verifySocialToken = async (provider, idToken) => {
    if (provider === 'google') {
        const ticket = await googleClient.verifyIdToken({
            idToken,
            audience: env.googleClientId
        });
        const payload = ticket.getPayload();
        return {
            providerId: payload.sub,
            email: payload.email,
            fullName: payload.name,
            avatarUrl: payload.picture
        };
    }

    if (provider === 'apple') {
        const payload = await appleSignin.verifyIdToken(idToken, {
            audience: env.appleClientId
        });
        return {
            providerId: payload.sub,
            email: payload.email,
            fullName: undefined,
            avatarUrl: undefined
        };
    }

    throw httpError('Unsupported auth provider', 400, 'UNSUPPORTED_PROVIDER');
};

const socialSignIn = async ({ provider, idToken, fullName, phone, avatarUrl }) => {
    if (!idToken) throw httpError('idToken is required', 400, 'BAD_REQUEST');

    let profile;
    try {
        profile = await verifySocialToken(provider, idToken);
    } catch (err) {
        throw httpError('Invalid social login token', 401, 'INVALID_SOCIAL_TOKEN');
    }

    // The verified token is the source of truth for identity fields (email, and
    // name/photo when the provider supplies them). Client-collected values act as
    // fallbacks — Apple never returns name/photo, and phone comes from the client.
    const resolvedFullName = profile.fullName || fullName;
    const resolvedAvatarUrl = profile.avatarUrl || avatarUrl;

    // Match by provider identity first, then fall back to email linking.
    let user = await User.findOne({ authProvider: provider, providerId: profile.providerId });
    let isNew = false;

    if (!user && profile.email) {
        user = await User.findOne({ email: profile.email.toLowerCase().trim() });
    }

    if (user) {
        // Link the social identity if not already set, and backfill any
        // profile fields the account is still missing.
        let dirty = false;
        if (!user.providerId) {
            user.authProvider = provider;
            user.providerId = profile.providerId;
            dirty = true;
        }
        if (!user.fullName && resolvedFullName) { user.fullName = resolvedFullName; dirty = true; }
        if (!user.avatarUrl && resolvedAvatarUrl) { user.avatarUrl = resolvedAvatarUrl; dirty = true; }
        if (!user.phone && phone) { user.phone = phone; dirty = true; }
        if (dirty) await user.save();
    } else {
        if (!profile.email) {
            throw httpError('Email not available from provider', 400, 'NO_PROVIDER_EMAIL');
        }
        user = await User.create({
            email: profile.email.toLowerCase().trim(),
            fullName: resolvedFullName,
            avatarUrl: resolvedAvatarUrl,
            phone: phone || undefined,
            authProvider: provider,
            providerId: profile.providerId
        });
        isNew = true;
    }

    // First-time social users may have been invited as a caregiver already —
    // assign those children up front so they skip baby onboarding.
    let autoJoinedChildren = [];
    if (isNew) {
        const invitesService = require('./invites.service');
        autoJoinedChildren = await invitesService.autoAcceptInvitesForUser(user);
    }

    const token = generateToken(user._id);
    const onboarding = await getOnboardingStatus(user._id);
    return {
        user: await User.findById(user._id),
        token,
        onboarding,
        hasChildren: onboarding.hasChildren,
        isNew,
        autoJoinedChildren
    };
};

const updateAvatar = async (userId, dataUri) => {
    const user = await User.findByIdAndUpdate(
        userId,
        { avatarUrl: dataUri, updatedAt: Date.now() },
        { new: true }
    );
    if (!user) throw httpError('User not found', 404, 'USER_NOT_FOUND');
    return user;
};

module.exports = {
    generateToken,
    signUpWithEmail,
    signInWithEmail,
    updateProfile,
    getOnboardingStatus,
    getProfileStats,
    changeEmail,
    changePassword,
    exportData,
    deleteAccount,
    requestPasswordReset,
    resetPassword,
    socialSignIn,
    updateAvatar
};
