const authService = require('../services/auth.service');

const signup = async (req, res, next) => {
    try {
        if (!req.body.name || !req.body.email || !req.body.password) {
            res.status(400).json({
                success: false,
                error: 'All fields are required',
                code: 'BAD_REQUEST'
            });
            return;
        }

        const { user, token } = await authService.signUpWithEmail(req.body);
        res.status(201).json({
            success: true,
            user,
            token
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
        const { user, token, hasChildren } = await authService.signInWithEmail(req.body);
        res.status(200).json({
            success: true,
            user,
            token,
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

module.exports = {
    signup,
    signin,
    signout,
    getMe,
    updateMe,
    getOnboardingStatus
};
