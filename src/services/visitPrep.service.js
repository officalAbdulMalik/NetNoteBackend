const VisitPrep = require('../models/VisitPrep');
const Child = require('../models/Child');
const Log = require('../models/Log');
const Appointment = require('../models/Appointment');
const FamilyMember = require('../models/FamilyMember');
const ChildMilestone = require('../models/ChildMilestone');
const aiInsightService = require('./ai_insight.service');
const healthInsightService = require('./healthInsight.service');

const DEFAULT_SUMMARY_DAYS = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MS_PER_HOUR = 60 * 60 * 1000;

const round1 = (num) => Math.round(num * 10) / 10;

const getVisitPrepByAppointment = async (appointmentId) => {
    return await VisitPrep.findOne({ appointmentId });
};

const createOrUpdateVisitPrep = async (appointmentId, data) => {
    return await VisitPrep.findOneAndUpdate(
        { appointmentId },
        { ...data, appointmentId, updatedAt: Date.now() },
        { new: true, upsert: true, runValidators: true }
    );
};

const addQuestion = async (appointmentId, questionText) => {
    return await VisitPrep.findOneAndUpdate(
        { appointmentId },
        { $push: { questions: { text: questionText, isChecked: false, isAiGenerated: false } } },
        { new: true }
    );
};

const toggleQuestion = async (appointmentId, questionId, isChecked) => {
    return await VisitPrep.findOneAndUpdate(
        { appointmentId, "questions._id": questionId },
        { $set: { "questions.$.isChecked": isChecked } },
        { new: true }
    );
};

const generateAndSaveVisitPrep = async (appointmentId) => {
    try {
        const appointment = await Appointment.findById(appointmentId);
        if (!appointment) return null;

        const child = await Child.findById(appointment.childId);
        const logs = await Log.find({ childId: appointment.childId })
            .sort({ loggedAt: -1 })
            .limit(50);

        const aiResult = await aiInsightService.generateVisitPrepAI(child, logs, appointment);
        if (!aiResult) return null;

        return await VisitPrep.findOneAndUpdate(
            { appointmentId },
            { 
                ...aiResult, 
                childId: appointment.childId, 
                appointmentId, 
                updatedAt: Date.now() 
            },
            { new: true, upsert: true }
        );
    } catch (error) {
        console.error('Error in generateAndSaveVisitPrep:', error);
        return null;
    }
};

/**
 * Build a deterministic summary of recent activity from the baby's logs over
 * the last `days` window. This always returns a result (even with no AI) so the
 * visit-prep screen has real data to show immediately.
 */
const buildRecentActivitySummary = (logs = [], child = {}, completedMilestones = [], days = DEFAULT_SUMMARY_DAYS) => {
    const weightUnit = child.weightUnit || 'KG';
    const byCategory = (cat) => logs.filter((log) => log.category === cat);

    // Weight change: compare the most recent growth weight to the earliest in window.
    const growthLogs = byCategory('growth')
        .filter((log) => typeof log.details?.weight === 'number')
        .sort((a, b) => new Date(a.loggedAt) - new Date(b.loggedAt));
    let weight = null;
    if (growthLogs.length) {
        const current = growthLogs[growthLogs.length - 1].details.weight;
        const previous = growthLogs[0].details.weight;
        const change = round1(current - previous);
        weight = {
            current: round1(current),
            previous: round1(previous),
            change,
            unit: weightUnit,
            trend: change > 0 ? 'up' : change < 0 ? 'down' : 'flat',
            measurements: growthLogs.length
        };
    }

    // Sleep pattern: average hours per day from sessions with start/end times.
    const sleepLogs = byCategory('sleep');
    let totalSleepMs = 0;
    let timedSleepSessions = 0;
    sleepLogs.forEach((log) => {
        const start = log.details?.startTime ? new Date(log.details.startTime) : null;
        const end = log.details?.endTime ? new Date(log.details.endTime) : null;
        if (start && end && end > start) {
            totalSleepMs += end - start;
            timedSleepSessions += 1;
        }
    });
    const sleep = {
        totalSessions: sleepLogs.length,
        avgHoursPerDay: timedSleepSessions
            ? round1(totalSleepMs / MS_PER_HOUR / days)
            : null,
        avgSessionHours: timedSleepSessions
            ? round1(totalSleepMs / MS_PER_HOUR / timedSleepSessions)
            : null
    };

    // Feeding cadence.
    const feedingLogs = [...byCategory('feeding'), ...byCategory('bottle')];
    const feeding = {
        totalSessions: feedingLogs.length,
        avgPerDay: feedingLogs.length ? round1(feedingLogs.length / days) : 0
    };

    // Medications given.
    const medLogs = byCategory('meds').sort((a, b) => new Date(b.loggedAt) - new Date(a.loggedAt));
    const medMap = new Map();
    medLogs.forEach((log) => {
        const name = log.details?.medName || 'Medication';
        const entry = medMap.get(name) || { name, dosage: log.details?.dosage || null, count: 0, lastGivenAt: log.loggedAt };
        entry.count += 1;
        medMap.set(name, entry);
    });
    const medications = Array.from(medMap.values());

    // Milestones achieved: logged milestones in window + completed ChildMilestone records.
    const milestonesAchieved = [
        ...byCategory('milestone').map((log) => ({
            title: log.details?.milestone || log.notes || 'Milestone',
            achievedAt: log.loggedAt,
            source: 'log'
        })),
        ...completedMilestones.map((cm) => ({
            title: cm.milestoneId?.title || 'Milestone',
            achievedAt: cm.completedAt,
            source: 'tracker'
        }))
    ].sort((a, b) => new Date(b.achievedAt) - new Date(a.achievedAt));

    // Symptoms reported.
    const symptoms = byCategory('symptom').map((log) => ({
        symptoms: log.details?.symptoms || [],
        notes: log.notes || null,
        loggedAt: log.loggedAt
    }));

    return {
        rangeLabel: `last ${days} days`,
        periodDays: days,
        totalLogs: logs.length,
        weight,
        sleep,
        feeding,
        diapers: { total: byCategory('diaper').length },
        medications,
        milestonesAchieved,
        symptoms
    };
};

/**
 * Aggregate everything the Visit Prep screen needs for a single appointment:
 * appointment header, AI-generated questions, a deterministic recent-activity
 * summary, and the latest active AI health flags.
 *
 * AI questions are generated asynchronously. If they aren't ready yet, the
 * payload is returned with generationStatus: 'generating' and generation is
 * kicked off in the background so the client can poll the same endpoint.
 */
const getVisitPrepDetail = async (appointmentId, { days = DEFAULT_SUMMARY_DAYS, userId } = {}) => {
    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
        return { notFound: true };
    }

    // Verify the requesting user actually has access to this child.
    if (userId) {
        const member = await FamilyMember.findOne({
            childId: appointment.childId,
            userId,
            isActive: true
        });
        if (!member) {
            return { forbidden: true };
        }
    }

    const since = new Date(Date.now() - days * MS_PER_DAY);

    const [child, logs, completedMilestones, latestInsight, existingPrep] = await Promise.all([
        Child.findById(appointment.childId),
        Log.find({ childId: appointment.childId, loggedAt: { $gte: since } }).sort({ loggedAt: -1 }),
        ChildMilestone.find({ childId: appointment.childId, status: 'completed', completedAt: { $gte: since } })
            .populate('milestoneId', 'title category'),
        healthInsightService.getLatestInsight(appointment.childId),
        VisitPrep.findOne({ appointmentId })
    ]);

    const recentActivity = buildRecentActivitySummary(logs, child || {}, completedMilestones, days);

    // Determine AI question generation state.
    let prep = existingPrep;
    let generationStatus;
    const hasAiQuestions = prep?.questions?.some((q) => q.isAiGenerated);

    if (hasAiQuestions) {
        generationStatus = 'ready';
    } else if (appointment.aiVisitPrep === false) {
        generationStatus = 'disabled';
    } else if (!aiInsightService || !child) {
        generationStatus = 'unavailable';
    } else {
        // Kick off generation in the background; client polls the same endpoint.
        generationStatus = 'generating';
        generateAndSaveVisitPrep(appointmentId)
            .catch((err) => console.error('[getVisitPrepDetail] background generation failed:', err?.message || err));
    }

    return {
        appointmentId: String(appointment._id),
        generationStatus,
        appointment: {
            id: String(appointment._id),
            title: appointment.title,
            type: appointment.type,
            dateTime: appointment.dateTime,
            doctorName: appointment.doctorName || null,
            location: appointment.location || null,
            status: appointment.status
        },
        child: child ? { id: String(child._id), name: child.name } : null,
        description: prep?.description || null,
        questions: (prep?.questions || []).map((q) => ({
            id: String(q._id),
            text: q.text,
            isChecked: q.isChecked,
            isAiGenerated: q.isAiGenerated
        })),
        summaryItems: prep?.summaryItems || [],
        recentActivity,
        aiFlags: latestInsight?.flags || [],
        insightGeneratedAt: latestInsight?.insightDate || null
    };
};

module.exports = {
    getVisitPrepByAppointment,
    createOrUpdateVisitPrep,
    addQuestion,
    toggleQuestion,
    generateAndSaveVisitPrep,
    buildRecentActivitySummary,
    getVisitPrepDetail
};
