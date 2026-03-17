const CaregiverInvite = require('../models/CaregiverInvite');
const FamilyMember = require('../models/FamilyMember');
const User = require('../models/User');
const Child = require('../models/Child');
const emailService = require('./email.service');

const sendInvite = async ({ childId, invitedBy, email, role }) => {
    // Check not already FamilyMember
    const user = await User.findOne({ email });
    if (user) {
        const isMember = await FamilyMember.findOne({ childId, userId: user._id, isActive: true });
        if (isMember) {
            const error = new Error('User is already a family member');
            error.status = 409;
            error.code = 'ALREADY_MEMBER';
            throw error;
        }
    }

    // Check no pending invite
    const pendingInvite = await CaregiverInvite.findOne({ childId, email, status: 'pending' });
    if (pendingInvite) {
        const error = new Error('An invitation is already pending for this email');
        error.status = 409;
        error.code = 'INVITE_PENDING';
        throw error;
    }

    const invite = await CaregiverInvite.create({
        childId,
        invitedBy,
        email,
        role
    });

    const child = await Child.findById(childId);
    const inviter = await User.findById(invitedBy);

    await emailService.sendCaregiverInvite({
        to: email,
        inviterName: inviter.fullName || inviter.email,
        childName: child.name,
        role,
        token: invite.token
    });

    return invite;
};

const getPendingInvites = (childId) => {
    return CaregiverInvite.find({ childId, status: 'pending' })
        .select('-token')
        .sort({ createdAt: -1 });
};

const cancelInvite = (inviteId) => {
    return CaregiverInvite.findByIdAndUpdate(inviteId, { status: 'cancelled' }, { new: true });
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
        childName: invite.childId.name,
        childPhoto: invite.childId.photoUrl,
        inviterName: invite.invitedBy.fullName,
        inviterAvatar: invite.invitedBy.avatarUrl,
        role: invite.role,
        expiresAt: invite.expiresAt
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

    invite.status = 'accepted';
    invite.acceptedAt = Date.now();
    await invite.save();

    return { childId: invite.childId, role: invite.role };
};

module.exports = {
    sendInvite,
    getPendingInvites,
    cancelInvite,
    previewInvite,
    acceptInvite
};
