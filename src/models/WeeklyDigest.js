const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const weeklyDigestSchema = new mongoose.Schema({
    _id: {
        type: String,
        default: uuidv4
    },
    childId: {
        type: String,
        ref: 'Child',
        required: true
    },
    headline: {
        type: String,
        required: true
    },
    summary: {
        type: String,
        required: true
    },
    highlights: [{
        icon: {
            type: String,
            enum: ['feeding', 'sleep', 'growth', 'milestone', 'symptom', 'appointment', 'caregiver', 'activity', 'health', 'other']
        },
        text: String
    }],
    lookingAhead: {
        type: String
    },
    caregiverNote: {
        type: String
    },
    startDate: {
        type: Date,
        required: true
    },
    endDate: {
        type: Date,
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    _id: false,
    timestamps: true
});

weeklyDigestSchema.index({ childId: 1, endDate: -1 });

module.exports = mongoose.model('WeeklyDigest', weeklyDigestSchema);
