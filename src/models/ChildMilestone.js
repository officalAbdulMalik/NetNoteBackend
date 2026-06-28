const mongoose = require('mongoose');

const childMilestoneSchema = new mongoose.Schema({
    childId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Child',
        required: true
    },
    milestoneId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Milestone',
        required: true
    },
    status: {
        type: String,
        enum: ['not_started', 'in_progress', 'completed'],
        default: 'not_started'
    },
    completedAt: {
        type: Date
    },
    notes: {
        type: String
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

childMilestoneSchema.index({ childId: 1, milestoneId: 1 }, { unique: true });

module.exports = mongoose.model('ChildMilestone', childMilestoneSchema);
