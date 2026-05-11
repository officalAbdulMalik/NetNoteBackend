const WeeklyDigest = require('../models/WeeklyDigest');
const Child = require('../models/Child');
const Log = require('../models/Log');
const Appointment = require('../models/Appointment');
const aiInsightService = require('./ai_insight.service');

const getLatestDigest = async (childId) => {
    return await WeeklyDigest.findOne({ childId }).sort({ endDate: -1 });
};

const generateWeeklyDigest = async (childId) => {
    try {
        const child = await Child.findById(childId);
        if (!child) return null;

        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(endDate.getDate() - 7);

        // Fetch logs for the past 7 days
        const logs = await Log.find({
            childId,
            loggedAt: { $gte: startDate, $lte: endDate }
        }).populate('createdBy', 'name');

        // Fetch upcoming appointments for the next 7 days
        const upcomingAppointments = await Appointment.find({
            childId,
            dateTime: { $gte: endDate, $lte: new Date(endDate.getTime() + 7 * 24 * 60 * 60 * 1000) }
        });

        // Filter categories
        const feedingLogs = logs.filter(l => ['feeding', 'bottle', 'pump'].includes(l.category));
        const sleepLogs = logs.filter(l => l.category === 'sleep');
        const growthLogs = logs.filter(l => l.category === 'growth');
        const symptomLogs = logs.filter(l => l.category === 'symptom');
        const milestoneLogs = logs.filter(l => l.category === 'milestone');

        // Caregiver stats
        const caregiverCounts = {};
        logs.forEach(l => {
            const name = l.createdBy?.name || 'Unknown';
            caregiverCounts[name] = (caregiverCounts[name] || 0) + 1;
        });

        const babyInfo = {
            name: child.name,
            ageInWeeks: Math.floor((endDate - child.dateOfBirth) / 604800000),
            ageInMonths: Math.floor((endDate - child.dateOfBirth) / (30.44 * 24 * 60 * 60 * 1000)),
            gender: child.gender
        };

        // Simplified summary for AI
        const weekSummary = {
            startDate: startDate.toISOString().split('T')[0],
            endDate: endDate.toISOString().split('T')[0],
            totalLogs: logs.length,
            feeding: {
                totalSessions: feedingLogs.length,
                avgSessionsPerDay: (feedingLogs.length / 7).toFixed(1)
            },
            sleep: {
                totalSessions: sleepLogs.length,
                avgSessionsPerDay: (sleepLogs.length / 7).toFixed(1)
            },
            growth: {
                latestWeightKg: growthLogs[0]?.details.weight || child.birthWeightKg,
                latestHeightCm: growthLogs[0]?.details.height || child.birthHeight
            },
            symptoms: symptomLogs.slice(0, 5).map(s => ({ 
                symptom: s.details.symptoms?.[0] || 'Unknown', 
                loggedAt: s.loggedAt 
            })),
            milestonesAchieved: milestoneLogs.map(m => m.details.milestone),
            caregiverLogs: Object.keys(caregiverCounts).length >= 2 ? caregiverCounts : undefined
        };

        const upcomingThisWeek = {
            appointments: upcomingAppointments.map(a => ({
                type: a.type,
                title: a.title,
                doctorName: a.doctorName,
                date: a.dateTime.toISOString().split('T')[0]
            }))
        };

        const aiResult = await aiInsightService.generateWeeklyDigestAI(babyInfo, weekSummary, upcomingThisWeek);
        if (!aiResult) return null;

        // Save to DB
        return await WeeklyDigest.create({
            ...aiResult,
            childId,
            startDate,
            endDate
        });
    } catch (error) {
        console.error('Error in generateWeeklyDigest:', error);
        return null;
    }
};

module.exports = {
    getLatestDigest,
    generateWeeklyDigest
};
