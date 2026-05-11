const Log = require('../models/Log');
const Appointment = require('../models/Appointment');
const Vaccine = require('../models/Vaccine');
const HealthInsight = require('../models/HealthInsight');
const milestoneService = require('./milestone.service');
const Child = require('../models/Child');
const aiInsightService = require('./ai_insight.service');
const VisitPrep = require('../models/VisitPrep');

const getDashboardSummary = async (childId, userId) => {
    const child = await Child.findById(childId);
    if (!child) throw new Error('Child not found');

    const months = Math.floor((Date.now() - child.dateOfBirth) / (30.44 * 24 * 60 * 60 * 1000));

    const [
        recentActivity,
        upcomingAppointment,
        latestInsight,
        milestoneProgress,
        latestGrowthArray,
        aiContextLogs,
        recentAppointments
    ] = await Promise.all([
        Log.find({ childId }).sort({ loggedAt: -1 }).limit(5),
        Appointment.findOne({
            childId,
            dateTime: { $gt: new Date() }
        }).sort({ dateTime: 1 }).populate('visitPrep'),
        HealthInsight.findOne({ childId }).sort({ insightDate: -1 }),
        milestoneService.getMilestoneProgress(childId, months),
        Log.find({ childId, category: 'growth' }).sort({ loggedAt: -1 }).limit(1),
        Log.find({ childId }).sort({ loggedAt: -1 }).limit(20), // More logs for AI
        Appointment.find({ childId }).sort({ dateTime: -1 }).limit(5).populate('visitPrep') // Recent/Upcoming appointments for AI
    ]);

    const latestGrowth = latestGrowthArray[0] || {
        height: child.birthHeight,
        weight: child.birthWeightKg,
        loggedAt: child.createdAt
    };

    // Generate new AI Insight if needed (or every time for now as requested)
    let aiInsight = latestInsight;
    const shouldGenerateNew = !latestInsight || (Date.now() - new Date(latestInsight.generatedAt).getTime() > 24 * 60 * 60 * 1000);

    if (shouldGenerateNew) {
        const generated = await aiInsightService.generateChildInsights(aiContextLogs, recentAppointments, child);
        if (generated) {
            aiInsight = await HealthInsight.create({
                childId,
                ...generated,
                insightDate: new Date(),
                generatedAt: new Date()
            });
        }
    }

    return {
        child,
        recentActivity,
        upcomingAppointment,
        latestInsight: aiInsight,
        milestoneProgress,
        latestGrowth
    };
};

module.exports = {
    getDashboardSummary
};
