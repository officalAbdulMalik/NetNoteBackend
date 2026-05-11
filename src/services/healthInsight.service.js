const HealthInsight = require('../models/HealthInsight');

const getLatestInsight = async (childId) => {
    return await HealthInsight.findOne({ childId }).sort({ insightDate: -1 });
};

const getInsightHistory = async (childId, limit = 10) => {
    return await HealthInsight.find({ childId }).sort({ insightDate: -1 }).limit(limit);
};

// In a real app, this would be called by an AI worker or periodically
const saveInsight = async (insightData) => {
    const insight = new HealthInsight(insightData);
    return await insight.save();
};

module.exports = {
    getLatestInsight,
    getInsightHistory,
    saveInsight
};
