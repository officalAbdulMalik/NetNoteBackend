const Milestone = require('../models/Milestone');
const ChildMilestone = require('../models/ChildMilestone');
const notificationService = require('./notification.service');

const getAllMilestones = async () => {
    return await Milestone.find().sort({ minAgeMonths: 1 });
};

const getMilestonesByAge = async (months) => {
    return await Milestone.find({
        minAgeMonths: { $lte: months },
        maxAgeMonths: { $gte: months }
    });
};

const getChildMilestones = async (childId) => {
    return await ChildMilestone.find({ childId }).populate('milestoneId');
};

const updateChildMilestone = async (childId, milestoneId, data, actorUserId) => {
    const { status, notes, completedAt } = data;
    const updated = await ChildMilestone.findOneAndUpdate(
        { childId, milestoneId },
        {
            status,
            notes,
            completedAt: status === 'completed' ? (completedAt || new Date()) : null,
            updatedAt: Date.now()
        },
        { new: true, upsert: true }
    );

    // Celebrate completed milestones with the other caregivers.
    if (status === 'completed') {
        try {
            const milestone = await Milestone.findById(milestoneId).select('title');
            await notificationService.notifyCaregivers({
                childId,
                actorUserId,
                category: 'milestone',
                content: ({ actorName, childName }) => ({
                    title: `🎉 ${childName} reached a milestone!`,
                    subtitle: milestone?.title
                        ? `${actorName} marked "${milestone.title}" complete.`
                        : `${actorName} marked a milestone complete.`,
                    actions: [
                        {
                            label: 'View milestones',
                            actionType: 'view_milestones',
                            payload: { childId: String(childId) }
                        }
                    ],
                    data: {
                        type: 'milestone',
                        childId: String(childId),
                        milestoneId: String(milestoneId)
                    }
                })
            });
        } catch (err) {
            console.error('Failed to notify caregivers of milestone completion:', err?.message || err);
        }
    }

    return updated;
};

const getMilestoneProgress = async (childId, months) => {
    const relevantMilestones = await getMilestonesByAge(months);
    const completedMilestones = await ChildMilestone.find({
        childId,
        milestoneId: { $in: relevantMilestones.map(m => m._id) },
        status: 'completed'
    });

    const total = relevantMilestones.length;
    const completed = completedMilestones.length;
    const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

    return {
        total,
        completed,
        percentage,
        nextMilestone: relevantMilestones.find(m => !completedMilestones.some(c => String(c.milestoneId) === String(m._id)))
    };
};

module.exports = {
    getAllMilestones,
    getMilestonesByAge,
    getChildMilestones,
    updateChildMilestone,
    getMilestoneProgress
};
