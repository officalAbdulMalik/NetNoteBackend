const healthInsightService = require('../services/healthInsight.service');

const getLatestInsight = async (req, res, next) => {
    try {
        const { childId } = req.query;
        if (!childId) {
            return res.status(400).json({ success: false, error: 'childId is required' });
        }
        const insight = await healthInsightService.getLatestInsight(childId);
        res.status(200).json({ success: true, data: insight });
    } catch (error) {
        next(error);
    }
};

const getInsightHistory = async (req, res, next) => {
    try {
        const { childId, limit } = req.query;
        if (!childId) {
            return res.status(400).json({ success: false, error: 'childId is required' });
        }
        const history = await healthInsightService.getInsightHistory(childId, limit ? parseInt(limit) : 10);
        res.status(200).json({ success: true, data: history });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getLatestInsight,
    getInsightHistory
};
