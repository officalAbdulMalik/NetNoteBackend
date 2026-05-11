const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const childMilestoneSchema = new mongoose.Schema({
    _id: {
        type: String,
        default: uuidv4
    },
    childId: {
        type: String,
        ref: 'Child',
        required: true
    },
    milestoneId: {
        type: String,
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
}, {
    _id: false
});

childMilestoneSchema.index({ childId: 1, milestoneId: 1 }, { unique: true });

module.exports = mongoose.model('ChildMilestone', childMilestoneSchema);
