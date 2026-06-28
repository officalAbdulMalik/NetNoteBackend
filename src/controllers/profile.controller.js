const profileService = require('../services/profile.service');

const getProfileSummary = async (req, res, next) => {
    try {
        const summary = await profileService.getProfileSummary(req.user._id);
        res.status(200).json({
            success: true,
            data: summary
        });
    } catch (error) {
        next(error);
    }
};

const setActiveChild = async (req, res, next) => {
    try {
        const { childId } = req.body;
        if (!childId) {
            return res.status(400).json({
                success: false,
                error: 'childId is required',
                code: 'CHILD_ID_REQUIRED'
            });
        }

        await profileService.setActiveChild(req.user._id, childId);
        const summary = await profileService.getProfileSummary(req.user._id);

        res.status(200).json({
            success: true,
            data: summary
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getProfileSummary,
    setActiveChild
};
