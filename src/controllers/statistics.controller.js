const statisticsService = require('../services/statistics.service');

const getStatistics = async (req, res, next) => {
    try {
        const { childId } = req.params;
        const { category, timeFilter } = req.query;

        if (!childId) {
            return res.status(400).json({ success: false, error: 'childId is required' });
        }

        const statistics = await statisticsService.getStatistics(
            childId,
            category || 'Feeding',
            timeFilter || 'This Week'
        );

        const summary = await statisticsService.getSummary(childId);

        res.status(200).json({
            success: true,
            data: {
                statistics,
                summary
            }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getStatistics
};
