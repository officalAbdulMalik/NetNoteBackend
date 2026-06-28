const Log = require('../models/Log');
const Appointment = require('../models/Appointment');
const Child = require('../models/Child');
const HealthInsight = require('../models/HealthInsight');
const milestoneService = require('./milestone.service');
const aiInsightService = require('./ai_insight.service');

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

const round1 = (value) => Math.round(value * 10) / 10;

/**
 * Heuristic 0-10 scores per area, used both to guide the AI and as a fallback.
 * These are gentle, age-agnostic estimates — the AI refines them with context.
 */
const buildHeuristicScores = ({ categoryCounts, sleepHoursPerDay, loggingDays, milestonePercentage, growthEntries }) => {
    const feedingPerDay = (categoryCounts.feeding || 0) / 30;
    const symptomCount = categoryCounts.symptom || 0;

    return {
        sleep: round1(Math.min(10, (sleepHoursPerDay / 14) * 10)) || 0,
        feeding: round1(Math.min(10, (feedingPerDay / 7) * 10)) || 0,
        growth: growthEntries >= 2 ? 7.5 : (growthEntries === 1 ? 6 : 4),
        milestones: round1((milestonePercentage / 100) * 10),
        healthLogs: round1(Math.min(10, (loggingDays / 30) * 10 - Math.min(3, symptomCount)))
    };
};

/**
 * Gather and summarise the last 30 days of activity for a child into a compact
 * digest that is cheap to send to Gemini.
 */
const buildHealthDigest = async (childId) => {
    const child = await Child.findById(childId);
    if (!child) {
        const err = new Error('Child not found');
        err.statusCode = 404;
        throw err;
    }

    const since = new Date(Date.now() - THIRTY_DAYS_MS);
    const ageMonths = Math.floor((Date.now() - new Date(child.dateOfBirth).getTime()) / (30.44 * 24 * 60 * 60 * 1000));

    const [logs, growthLogs, upcomingAppointment, milestoneProgress, latestInsight] = await Promise.all([
        Log.find({ childId, loggedAt: { $gte: since } }).sort({ loggedAt: -1 }),
        Log.find({ childId, category: 'growth' }).sort({ loggedAt: -1 }).limit(2),
        Appointment.findOne({ childId, dateTime: { $gt: new Date() } }).sort({ dateTime: 1 }),
        milestoneService.getMilestoneProgress(childId, ageMonths),
        HealthInsight.findOne({ childId }).sort({ insightDate: -1 })
    ]);

    const categoryCounts = logs.reduce((acc, log) => {
        acc[log.category] = (acc[log.category] || 0) + 1;
        return acc;
    }, {});

    // Total sleep hours across the window.
    let sleepHours = 0;
    logs.forEach((log) => {
        if (log.category === 'sleep' && log.details?.startTime && log.details?.endTime) {
            const dur = (new Date(log.details.endTime) - new Date(log.details.startTime)) / (1000 * 60 * 60);
            if (dur > 0) sleepHours += dur;
        }
    });

    // Distinct days that had at least one log (logging consistency).
    const loggingDays = new Set(
        logs.map((log) => new Date(log.loggedAt).toISOString().slice(0, 10))
    ).size;

    const latestGrowth = growthLogs[0]?.details || null;
    const prevGrowth = growthLogs[1]?.details || null;
    const weightChange = latestGrowth?.weight != null && prevGrowth?.weight != null
        ? round1(latestGrowth.weight - prevGrowth.weight)
        : null;

    const heuristicScores = buildHeuristicScores({
        categoryCounts,
        sleepHoursPerDay: sleepHours / 30,
        loggingDays,
        milestonePercentage: milestoneProgress?.percentage ?? 0,
        growthEntries: growthLogs.length
    });

    return {
        child: {
            name: child.name,
            gender: child.gender || null,
            ageMonths,
            weightUnit: child.weightUnit || 'KG',
            heightUnit: child.heightUnit || 'CM'
        },
        rangeDays: 30,
        totalLogs: logs.length,
        loggingDays,
        categoryCounts,
        sleep: {
            totalHours: round1(sleepHours),
            avgHoursPerDay: round1(sleepHours / 30)
        },
        feeding: {
            total: categoryCounts.feeding || 0,
            avgPerDay: round1((categoryCounts.feeding || 0) / 30)
        },
        diaper: {
            total: categoryCounts.diaper || 0
        },
        symptomCount: categoryCounts.symptom || 0,
        growth: latestGrowth ? {
            latestWeight: latestGrowth.weight ?? null,
            latestHeight: latestGrowth.height ?? null,
            weightChange,
            entries: growthLogs.length
        } : null,
        milestones: {
            total: milestoneProgress?.total ?? 0,
            completed: milestoneProgress?.completed ?? 0,
            percentage: milestoneProgress?.percentage ?? 0,
            nextMilestoneTitle: milestoneProgress?.nextMilestone?.title || null
        },
        upcomingAppointment: upcomingAppointment ? {
            id: upcomingAppointment._id,
            title: upcomingAppointment.title,
            type: upcomingAppointment.type,
            dateTime: upcomingAppointment.dateTime
        } : null,
        previousScoreSummary: latestInsight?.healthScore?.scoreSummary || null,
        heuristicScores
    };
};

/**
 * Build the AI health insights screen (AI summary + overall health score cards)
 * for the currently selected baby.
 */
const getHealthInsightsScreen = async (childId) => {
    const startedAt = Date.now();
    console.log('[aiHealthScreen] getHealthInsightsScreen started', { childId });

    const digest = await buildHealthDigest(childId);
    const cards = await aiInsightService.generateHealthScreenCards(digest);

    console.log('[aiHealthScreen] getHealthInsightsScreen finished', {
        childId,
        overall: cards?.healthScore?.overall ?? null,
        source: cards?.generatedFrom || 'fallback',
        elapsedMs: Date.now() - startedAt
    });

    return cards;
};

module.exports = {
    buildHealthDigest,
    getHealthInsightsScreen
};
