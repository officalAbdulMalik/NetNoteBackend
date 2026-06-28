const crypto = require('crypto');
const CaregiverInvite = require('../models/CaregiverInvite');
const FamilyMember = require('../models/FamilyMember');
const Notification = require('../models/Notification');
const User = require('../models/User');
const Child = require('../models/Child');
const emailService = require('./email.service');
const pushService = require('./push.service');
const { getDisplayName } = require('../utils/displayName');

const sendInvite = async ({ childId, invitedBy, email, role }) => {
    const normalizedEmail = email.toLowerCase().trim();

    const child = await Child.findById(childId);
    if (!child) {
        throw httpError('Child not found', 404, 'CHILD_NOT_FOUND');
    }

    const inviter = await User.findById(invitedBy);
    if (!inviter) {
        throw httpError('Inviter not found', 404, 'USER_NOT_FOUND');
    }
    const inviterName = getDisplayName(inviter, 'Someone');

    const user = await User.findOne({ email: normalizedEmail });

    // -----------------------------------------------------------------------
    // Existing user: assign the child directly (no manual accept step). We still
    // record a CaregiverInvite row (status 'accepted') for history/audit, create
    // the FamilyMember, and notify them in-app + by email.
    // -----------------------------------------------------------------------
    if (user) {
        const existingMember = await FamilyMember.findOne({ childId, userId: user._id });
        if (existingMember && existingMember.isActive) {
            throw httpError('User is already a family member', 409, 'ALREADY_MEMBER');
        }

        await FamilyMember.findOneAndUpdate(
            { childId, userId: user._id },
            { role, isActive: true },
            { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        // Default their active child if they don't have one selected yet.
        if (!user.activeChildId) {
            user.activeChildId = childId;
            await user.save();
        }

        const invite = await CaregiverInvite.create({
            childId,
            invitedBy,
            email: normalizedEmail,
            role,
            status: 'accepted',
            acceptedAt: Date.now()
        });

        // In-app notification: informational, since they've already been added.
        await Notification.create({
            userId: user._id,
            childId,
            category: 'caregiverActivity',
            title: `${inviterName} added you to ${child.name}'s care team`,
            subtitle: `You now have ${role} access.`,
            actions: [
                {
                    label: `Open ${child.name}`,
                    actionType: 'view_child',
                    payload: { childId, role }
                }
            ]
        });

        // Fail soft: the direct assignment + in-app notification are the primary
        // delivery, so a Resend/network/push error must not break the invite request.
        try {
            await emailService.sendCaregiverInviteExisting({
                to: normalizedEmail,
                inviterName,
                childName: child.name,
                role
            });
        } catch (err) {
            console.error('Failed to send existing-user invite email:', err?.message || err);
        }

        // Push notification to the invited user's registered devices.
        try {
            await pushService.sendToUser(user._id, {
                title: `${inviterName} added you to ${child.name}'s care team`,
                body: `You now have ${role} access.`,
                data: {
                    type: 'caregiver_invite',
                    childId: String(childId),
                    role
                }
            });
        } catch (err) {
            console.error('Failed to send existing-user invite push:', err?.message || err);
        }

        return {
            ...invite.toObject(),
            recipientExists: true,
            assigned: true,
            delivery: 'direct_assignment'
        };
    }

    // -----------------------------------------------------------------------
    // New user: no account yet, so we can't create a FamilyMember. Store a
    // pending invite and send the onboarding email. When they sign up with this
    // email, autoAcceptInvitesForUser() assigns the child automatically.
    // -----------------------------------------------------------------------
    const pendingInvite = await CaregiverInvite.findOne({ childId, email: normalizedEmail, status: 'pending' });
    if (pendingInvite) {
        throw httpError('An invitation is already pending for this email', 409, 'INVITE_PENDING');
    }

    const invite = await CaregiverInvite.create({
        childId,
        invitedBy,
        email: normalizedEmail,
        role
    });

    try {
        await emailService.sendCaregiverInvite({
            to: normalizedEmail,
            inviterName,
            childName: child.name,
            role,
            token: invite.token
        });
    } catch (err) {
        console.error('Failed to send new-user invite email:', err?.message || err);
    }

    return {
        ...invite.toObject(),
        recipientExists: false,
        assigned: false,
        delivery: 'email_link'
    };
};

// When a brand-new user signs up (or first signs in socially) with an email
// that was already invited as a caregiver, auto-accept those pending invites.
// This assigns the child(ren) to them up front so they skip the "add a child"
// onboarding screen — we already have the invite and its childId.
const autoAcceptInvitesForUser = async (user) => {
    const email = user.email.toLowerCase().trim();
    const invites = await CaregiverInvite.find({
        email,
        status: 'pending',
        expiresAt: { $gt: new Date() }
    });

    if (!invites.length) return [];

    const accepted = [];
    for (const invite of invites) {
        await FamilyMember.findOneAndUpdate(
            { childId: invite.childId, userId: user._id },
            { role: invite.role, isActive: true },
            { upsert: true, new: true }
        );

        invite.status = 'accepted';
        invite.acceptedAt = Date.now();
        invite.updatedAt = Date.now();
        await invite.save();

        accepted.push({ childId: invite.childId, role: invite.role });
    }

    // Default their active child to the first space they were invited into.
    if (!user.activeChildId && accepted.length) {
        user.activeChildId = accepted[0].childId;
        await user.save();
    }

    return accepted;
};

const httpError = (message, status, code) => {
    const error = new Error(message);
    error.status = status;
    error.code = code;
    return error;
};

const getPendingInvites = (childId) => {
    return CaregiverInvite.find({ childId, status: 'pending' })
        .select('-token')
        .sort({ createdAt: -1 });
};

// Production list with optional status filter (defaults to pending to match the UI).
const getInvites = (childId, status = 'pending') => {
    const query = { childId };
    if (status && status !== 'all') {
        query.status = status;
    }
    return CaregiverInvite.find(query)
        .select('-token')
        .populate('invitedBy', 'fullName avatarUrl email')
        .sort({ createdAt: -1 });
};

// Invites addressed to the logged-in user (their accept/reject inbox).
const getReceivedInvites = async (userEmail) => {
    return CaregiverInvite.find({
        email: userEmail.toLowerCase().trim(),
        status: 'pending',
        expiresAt: { $gt: new Date() }
    })
        .populate('childId', 'name photoUrl')
        .populate('invitedBy', 'fullName avatarUrl email')
        .sort({ createdAt: -1 });
};

const cancelInvite = async (inviteId, childId) => {
    const invite = await CaregiverInvite.findOne({ _id: inviteId, childId });
    if (!invite) {
        throw httpError('Invite not found', 404, 'INVITE_NOT_FOUND');
    }
    if (invite.status !== 'pending') {
        throw httpError(`Cannot cancel an invite that is already ${invite.status}`, 409, 'INVITE_NOT_PENDING');
    }
    invite.status = 'cancelled';
    invite.updatedAt = Date.now();
    await invite.save();
    const { token, ...rest } = invite.toObject();
    return rest;
};

const updateInvite = async (inviteId, childId, { role }) => {
    const invite = await CaregiverInvite.findOne({ _id: inviteId, childId });
    if (!invite) {
        throw httpError('Invite not found', 404, 'INVITE_NOT_FOUND');
    }
    if (invite.status !== 'pending') {
        throw httpError(`Cannot edit an invite that is already ${invite.status}`, 409, 'INVITE_NOT_PENDING');
    }
    invite.role = role;
    invite.updatedAt = Date.now();
    await invite.save();
    const { token, ...rest } = invite.toObject();
    return rest;
};

const resendInvite = async (inviteId, childId) => {
    const invite = await CaregiverInvite.findOne({ _id: inviteId, childId });
    if (!invite) {
        throw httpError('Invite not found', 404, 'INVITE_NOT_FOUND');
    }
    if (!['pending', 'expired'].includes(invite.status)) {
        throw httpError(`Cannot resend an invite that is ${invite.status}`, 409, 'INVITE_NOT_RESENDABLE');
    }

    // Refresh token and expiry so any previously sent link is invalidated.
    invite.token = crypto.randomBytes(32).toString('hex');
    invite.status = 'pending';
    invite.expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000);
    invite.updatedAt = Date.now();
    await invite.save();

    const child = await Child.findById(childId);
    const inviter = await User.findById(invite.invitedBy);
    const inviterName = getDisplayName(inviter, 'Someone');

    // The invited email may now belong to a registered user — branch the same way as sendInvite.
    const existingUser = await User.findOne({ email: invite.email });
    if (existingUser) {
        await emailService.sendCaregiverInviteExisting({
            to: invite.email,
            inviterName,
            childName: child.name,
            role: invite.role
        });
    } else {
        await emailService.sendCaregiverInvite({
            to: invite.email,
            inviterName,
            childName: child.name,
            role: invite.role,
            token: invite.token
        });
    }

    const { token, ...rest } = invite.toObject();
    return rest;
};

const rejectInvite = async (token, userId) => {
    const invite = await CaregiverInvite.findOne({ token, status: 'pending' });
    if (!invite) {
        throw httpError('Invite not found', 404, 'INVITE_NOT_FOUND');
    }

    const user = await User.findById(userId);
    if (user.email !== invite.email) {
        throw httpError('Email mismatch', 403, 'WRONG_EMAIL');
    }

    invite.status = 'rejected';
    invite.rejectedAt = Date.now();
    invite.updatedAt = Date.now();
    await invite.save();

    return { childId: invite.childId, status: 'rejected' };
};

const previewInvite = async (token) => {
    const invite = await CaregiverInvite.findOne({ token, status: 'pending' })
        .populate('childId', 'name photoUrl')
        .populate('invitedBy', 'fullName avatarUrl');

    if (!invite || invite.expiresAt < Date.now()) {
        const error = new Error('Invite not found or expired');
        error.status = 404;
        error.code = 'INVITE_NOT_FOUND';
        throw error;
    }

    return {
        inviteId: invite._id,
        childId: invite.childId._id,
        childName: invite.childId.name,
        childPhoto: invite.childId.photoUrl,
        inviterName: invite.invitedBy.fullName,
        inviterAvatar: invite.invitedBy.avatarUrl,
        invitationCode: invite._id,
        role: invite.role,
        expiresAt: invite.expiresAt,
        onboarding: {
            childName: invite.childId.name,
            invitationCode: invite._id,
            assignedRole: invite.role
        }
    };
};

const acceptInvite = async (token, userId) => {
    const invite = await CaregiverInvite.findOne({ token, status: 'pending' });

    if (!invite) {
        const error = new Error('Invite not found');
        error.status = 404;
        error.code = 'INVITE_NOT_FOUND';
        throw error;
    }

    if (invite.expiresAt < Date.now()) {
        invite.status = 'expired';
        await invite.save();
        const error = new Error('Invite expired');
        error.status = 410;
        error.code = 'INVITE_EXPIRED';
        throw error;
    }

    const user = await User.findById(userId);
    if (user.email !== invite.email) {
        const error = new Error('Email mismatch');
        error.status = 403;
        error.code = 'WRONG_EMAIL';
        throw error;
    }

    await FamilyMember.findOneAndUpdate(
        { childId: invite.childId, userId: user._id },
        { role: invite.role, isActive: true },
        { upsert: true, new: true }
    );

    if (!user.activeChildId) {
        user.activeChildId = invite.childId;
        await user.save();
    }

    invite.status = 'accepted';
    invite.acceptedAt = Date.now();
    await invite.save();

    return { childId: invite.childId, role: invite.role };
};

module.exports = {
    sendInvite,
    autoAcceptInvitesForUser,
    getPendingInvites,
    getInvites,
    getReceivedInvites,
    cancelInvite,
    updateInvite,
    resendInvite,
    previewInvite,
    acceptInvite,
    rejectInvite
};
