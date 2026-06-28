const mongoose = require('mongoose');

const milestoneSchema = new mongoose.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    category: {
        type: String,
        required: true,
        enum: ['Social/Emotional', 'Language/Communication', 'Cognitive', 'Movement/Physical']
    },
    minAgeMonths: {
        type: Number,
        required: true
    },
    maxAgeMonths: {
        type: Number,
        required: true
    },
    description: {
        type: String
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Milestone', milestoneSchema);
