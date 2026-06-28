const mongoose = require('mongoose');

const weeklyDigestSchema = new mongoose.Schema({
    childId: {
        type: mongoose.Schema.Types.ObjectId,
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
    timestamps: true
});

weeklyDigestSchema.index({ childId: 1, endDate: -1 });

module.exports = mongoose.model('WeeklyDigest', weeklyDigestSchema);
