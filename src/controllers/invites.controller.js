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
            data: { inviteId: invite._id }
        });
    } catch (error) {
        next(error);
    }
};

const getPendingInvites = async (req, res, next) => {
    try {
        const invites = await invitesService.getPendingInvites(req.params.childId);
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
        await invitesService.cancelInvite(req.params.inviteId);
        res.status(200).json({
            success: true,
            data: { message: 'Invite cancelled' }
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

module.exports = {
    sendInvite,
    getPendingInvites,
    cancelInvite,
    previewInvite,
    acceptInvite
};
