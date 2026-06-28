const invitesService = require('../services/invites.service');

const sendInvite = async (req, res, next) => {
    try {
        const { email, role } = req.body;
        const invite = await invitesService.sendInvite({
            childId: req.params.childId,
            invitedBy: req.user._id,
            email,
            role
        });

        res.status(201).json({
            success: true,
            data: {
                inviteId: invite._id,
                status: invite.status,
                expiresAt: invite.expiresAt,
                recipientExists: invite.recipientExists,
                assigned: invite.assigned,
                delivery: invite.delivery
            }
        });
    } catch (error) {
        next(error);
    }
};

const getPendingInvites = async (req, res, next) => {
    try {
        const status = req.query.status || 'pending';
        const invites = await invitesService.getInvites(req.params.childId, status);
        res.status(200).json({
            success: true,
            data: invites
        });
    } catch (error) {
        next(error);
    }
};

const getReceivedInvites = async (req, res, next) => {
    try {
        const invites = await invitesService.getReceivedInvites(req.user.email);
        res.status(200).json({
            success: true,
            data: invites
        });
    } catch (error) {
        next(error);
    }
};

const cancelInvite = async (req, res, next) => {
    try {
        await invitesService.cancelInvite(req.params.inviteId, req.params.childId);
        res.status(200).json({
            success: true,
            data: { message: 'Invite cancelled' }
        });
    } catch (error) {
        next(error);
    }
};

const updateInvite = async (req, res, next) => {
    try {
        const { role } = req.body;
        const invite = await invitesService.updateInvite(req.params.inviteId, req.params.childId, { role });
        res.status(200).json({
            success: true,
            data: invite
        });
    } catch (error) {
        next(error);
    }
};

const resendInvite = async (req, res, next) => {
    try {
        const invite = await invitesService.resendInvite(req.params.inviteId, req.params.childId);
        res.status(200).json({
            success: true,
            data: invite
        });
    } catch (error) {
        next(error);
    }
};

const previewInvite = async (req, res, next) => {
    try {
        const preview = await invitesService.previewInvite(req.params.token);
        res.status(200).json({
            success: true,
            data: preview
        });
    } catch (error) {
        next(error);
    }
};

const acceptInvite = async (req, res, next) => {
    try {
        const { token } = req.body;
        const result = await invitesService.acceptInvite(token, req.user._id);
        res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

const rejectInvite = async (req, res, next) => {
    try {
        const { token } = req.body;
        const result = await invitesService.rejectInvite(token, req.user._id);
        res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    sendInvite,
    getPendingInvites,
    getReceivedInvites,
    cancelInvite,
    updateInvite,
    resendInvite,
    previewInvite,
    acceptInvite,
    rejectInvite
};
