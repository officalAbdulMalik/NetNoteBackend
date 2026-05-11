const Milestone = require('../models/Milestone');
const ChildMilestone = require('../models/ChildMilestone');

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

const updateChildMilestone = async (childId, milestoneId, data) => {
    const { status, notes, completedAt } = data;
    return await ChildMilestone.findOneAndUpdate(
        { childId, milestoneId },
        {
            status,
            notes,
            completedAt: status === 'completed' ? (completedAt || new Date()) : null,
            updatedAt: Date.now()
        },
        { new: true, upsert: true }
    );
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
        nextMilestone: relevantMilestones.find(m => !completedMilestones.some(c => c.milestoneId === m._id))
    };
};

module.exports = {
    getAllMilestones,
    getMilestonesByAge,
    getChildMilestones,
    updateChildMilestone,
    getMilestoneProgress
};
