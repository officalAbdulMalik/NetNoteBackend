const milestoneService = require('../services/milestone.service');

const getAllMilestones = async (req, res, next) => {
    try {
        const milestones = await milestoneService.getAllMilestones();
        res.status(200).json({ success: true, data: milestones });
    } catch (error) {
        next(error);
    }
};

const getChildMilestones = async (req, res, next) => {
    try {
        const { childId } = req.params;
        const milestones = await milestoneService.getChildMilestones(childId);
        res.status(200).json({ success: true, data: milestones });
    } catch (error) {
        next(error);
    }
};

const updateMilestone = async (req, res, next) => {
    try {
        const { childId, milestoneId } = req.params;
        const milestone = await milestoneService.updateChildMilestone(childId, milestoneId, req.body, req.user._id);
        res.status(200).json({ success: true, data: milestone });
    } catch (error) {
        next(error);
    }
};

const getProgress = async (req, res, next) => {
    try {
        const { childId } = req.params;
        const { months } = req.query;
        if (!months) {
            return res.status(400).json({ success: false, error: 'months parameter is required' });
        }
        const progress = await milestoneService.getMilestoneProgress(childId, parseInt(months));
        res.status(200).json({ success: true, data: progress });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAllMilestones,
    getChildMilestones,
    updateMilestone,
    getProgress
};
