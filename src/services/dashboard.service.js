const Log = require('../models/Log');
const Appointment = require('../models/Appointment');
const Vaccine = require('../models/Vaccine');
const HealthInsight = require('../models/HealthInsight');
const milestoneService = require('./milestone.service');
const Child = require('../models/Child');
const aiInsightService = require('./ai_insight.service');
const VisitPrep = require('../models/VisitPrep');

// Flatten a log document so the nested `details` fields are merged into the
// top-level object. This gives the client (Flutter) a single flat map per
// activity instead of having to dig into a `details` sub-object.
const flattenLog = (log) => {
    if (!log) return log;
    const plain = typeof log.toObject === 'function' ? log.toObject() : { ...log };
    const { details, ...rest } = plain;
    return {
        ...rest,
        ...(details || {})
    };
};

const getDashboardSummary = async (childId, userId) => {
    const startedAt = Date.now();
    console.log('[dashboard] getDashboardSummary started', { childId, userId });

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
    console.log('[dashboard] base data loaded', {
        childId,
        recentActivityCount: recentActivity.length,
        hasUpcomingAppointment: Boolean(upcomingAppointment),
        hasLatestInsight: Boolean(latestInsight),
        milestonePercentage: milestoneProgress?.percentage ?? null,
        aiContextLogCount: aiContextLogs.length,
        recentAppointmentCount: recentAppointments.length,
        elapsedMs: Date.now() - startedAt
    });

    const latestGrowth = latestGrowthArray[0] || {
        height: child.birthHeight,
        weight: child.birthWeightKg,
        loggedAt: child.createdAt
    };

    // Generate new AI Insight if needed (or every time for now as requested)
    let aiInsight = latestInsight;
    const shouldGenerateNew = !latestInsight || (Date.now() - new Date(latestInsight.generatedAt).getTime() > 24 * 60 * 60 * 1000);
    console.log('[dashboard] insight freshness', {
        childId,
        shouldGenerateNew,
        latestInsightGeneratedAt: latestInsight?.generatedAt || null
    });

    if (shouldGenerateNew) {
        const insightStartedAt = Date.now();
        const generated = await aiInsightService.generateChildInsights(aiContextLogs, recentAppointments, child);
        if (generated) {
            aiInsight = await HealthInsight.create({
                childId,
                ...generated,
                insightDate: new Date(),
                generatedAt: new Date()
            });
        }
        console.log('[dashboard] insight generation complete', {
            childId,
            generated: Boolean(generated),
            savedInsightId: aiInsight?._id || null,
            elapsedMs: Date.now() - insightStartedAt
        });
    }

    const cardsStartedAt = Date.now();
    const dashboardCards = await aiInsightService.generateDashboardCards({
        child,
        logs: aiContextLogs,
        appointments: recentAppointments,
        latestGrowth,
        milestoneProgress,
        latestInsight: aiInsight
    });
    console.log('[dashboard] dashboard cards ready', {
        childId,
        smartInsightTitle: dashboardCards?.smartInsight?.title || null,
        nextMilestoneTitle: dashboardCards?.nextMilestone?.title || null,
        nextMilestoneSource: dashboardCards?.nextMilestone?.generatedFrom || null,
        elapsedMs: Date.now() - cardsStartedAt
    });

    const response = {
        child,
        recentActivity: recentActivity.map(flattenLog),
        upcomingAppointment,
        latestInsight: aiInsight,
        smartInsight: dashboardCards.smartInsight,
        milestoneProgress,
        nextMilestone: dashboardCards.nextMilestone,
        latestGrowth
    };

    console.log('[dashboard] getDashboardSummary finished', {
        childId,
        totalElapsedMs: Date.now() - startedAt
    });

    return response;
};

module.exports = {
    getDashboardSummary
};
