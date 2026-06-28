const aiHealthScreenService = require('../services/aiHealthScreen.service');

const getHealthInsightsScreen = async (req, res, next) => {
    try {
        const { childId } = req.params;
        if (!childId) {
            return res.status(400).json({ success: false, error: 'childId is required' });
        }

        const data = await aiHealthScreenService.getHealthInsightsScreen(childId);
        res.status(200).json({ success: true, data });
    } catch (error) {
        if (error.statusCode === 404) {
            return res.status(404).json({ success: false, error: error.message, code: 'CHILD_NOT_FOUND' });
        }
        next(error);
    }
};

module.exports = {
    getHealthInsightsScreen
};
