const weeklyDigestService = require('../services/weeklyDigest.service');

const getLatestDigest = async (req, res, next) => {
    try {
        const { childId } = req.query;
        if (!childId) {
            return res.status(400).json({ success: false, error: 'childId is required' });
        }
        const digest = await weeklyDigestService.getLatestDigest(childId);
        res.status(200).json({ success: true, data: digest });
    } catch (error) {
        next(error);
    }
};

const generateDigest = async (req, res, next) => {
    try {
        const { childId } = req.body;
        if (!childId) {
            return res.status(400).json({ success: false, error: 'childId is required' });
        }
        const digest = await weeklyDigestService.generateWeeklyDigest(childId);
        res.status(201).json({ success: true, data: digest });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getLatestDigest,
    generateDigest
};
