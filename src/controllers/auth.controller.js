const authService = require('../services/auth.service');
const { saveImage, deleteImageIfLocal, toAbsoluteUrl } = require('../utils/fileStorage');

const signup = async (req, res, next) => {
    try {
        // Accept either `fullName` (canonical) or legacy `name` from the client.
        const fullName = req.body.fullName || req.body.name;
        if (!fullName || !req.body.email || !req.body.password) {
            res.status(400).json({
                success: false,
                error: 'All fields are required',
                code: 'BAD_REQUEST'
            });
            return;
        }

        const { user, token, onboarding, hasChildren, autoJoinedChildren } =
            await authService.signUpWithEmail({ ...req.body, fullName });
        res.status(201).json({
            success: true,
            user,
            token,
            onboarding,
            hasChildren,
            autoJoinedChildren
        });
    } catch (error) {
        next(error);
    }
};

const signin = async (req, res, next) => {
    try {
        if (!req.body.email || !req.body.password) {
            const error = new Error('All fields are required');
            error.status = 400;
            error.code = 'BAD_REQUEST';
            res.status(error.status).json({
                success: false,
                error: error.message,
                code: error.code
            });
            return;
        }
        const { user, token, onboarding, hasChildren } = await authService.signInWithEmail(req.body);
        res.status(200).json({
            success: true,
            user,
            token,
            onboarding,
            hasChildren
        });
    } catch (error) {
        next(error);
    }
};

const signout = async (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Signed out successfully'
    });
};

const getMe = async (req, res) => {
    res.status(200).json({
        success: true,
        user: req.user
    });
};

const updateMe = async (req, res, next) => {
    try {
        const user = await authService.updateProfile(req.user._id, req.body);
        res.status(200).json({
            success: true,
            data: { user }
        });
    } catch (error) {
        next(error);
    }
};

const getOnboardingStatus = async (req, res, next) => {
    try {
        const status = await authService.getOnboardingStatus(req.user._id);
        res.status(200).json({
            success: true,
            data: status
        });
    } catch (error) {
        next(error);
    }
};

const getStats = async (req, res, next) => {
    try {
        const stats = await authService.getProfileStats(req.user._id);
        res.status(200).json({ success: true, data: stats });
    } catch (error) {
        next(error);
    }
};

const changeEmail = async (req, res, next) => {
    try {
        const { email, currentPassword } = req.body;
        const user = await authService.changeEmail(req.user._id, email, currentPassword);
        res.status(200).json({ success: true, data: { user } });
    } catch (error) {
        next(error);
    }
};

const changePassword = async (req, res, next) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const user = await authService.changePassword(req.user._id, currentPassword, newPassword);
        res.status(200).json({
            success: true,
            message: 'Password updated successfully',
            data: { user }
        });
    } catch (error) {
        next(error);
    }
};

const exportData = async (req, res, next) => {
    try {
        const data = await authService.exportData(req.user._id);
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', 'attachment; filename="nestnote-data-export.json"');
        res.status(200).json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

const deleteAccount = async (req, res, next) => {
    try {
        const { reason, details } = req.body || {};
        await authService.deleteAccount(req.user._id, { reason, details });
        res.status(200).json({ success: true, message: 'Account deleted' });
    } catch (error) {
        next(error);
    }
};

const forgotPassword = async (req, res, next) => {
    try {
        await authService.requestPasswordReset(req.body.email);
        res.status(200).json({
            success: true,
            message: 'If an account exists for that email, a reset link has been sent'
        });
    } catch (error) {
        next(error);
    }
};

const resetPassword = async (req, res, next) => {
    try {
        const { token, password } = req.body;
        const result = await authService.resetPassword(token, password);
        res.status(200).json({ success: true, ...result });
    } catch (error) {
        next(error);
    }
};

const socialLogin = async (req, res, next) => {
    try {
        const { provider, idToken, fullName, name, phone, avatarUrl, photo } = req.body;
        const result = await authService.socialSignIn({
            provider,
            idToken,
            fullName: fullName || name,
            phone,
            avatarUrl: avatarUrl || photo
        });
        res.status(200).json({ success: true, ...result });
    } catch (error) {
        next(error);
    }
};

const uploadAvatar = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                error: 'No image file provided (field name: "avatar")',
                code: 'NO_FILE'
            });
        }
        const oldAvatarUrl = req.user.avatarUrl;
        const newAvatarUrl = toAbsoluteUrl(req, saveImage(req.file.buffer, req.file.mimetype, 'avatars'));
        const user = await authService.updateAvatar(req.user._id, newAvatarUrl);

        if (oldAvatarUrl) {
            deleteImageIfLocal(oldAvatarUrl);
        }

        res.status(200).json({ success: true, data: { user } });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    signup,
    signin,
    signout,
    getMe,
    updateMe,
    getOnboardingStatus,
    getStats,
    changeEmail,
    changePassword,
    exportData,
    deleteAccount,
    forgotPassword,
    resetPassword,
    socialLogin,
    uploadAvatar
};
