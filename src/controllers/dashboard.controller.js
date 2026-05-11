const dashboardService = require('../services/dashboard.service');

const getSummary = async (req, res, next) => {
    try {
        const { childId } = req.params;
        const summary = await dashboardService.getDashboardSummary(childId, req.user._id);
        res.status(200).json({ success: true, data: summary });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getSummary
};
