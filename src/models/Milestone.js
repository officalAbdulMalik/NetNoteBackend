const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const milestoneSchema = new mongoose.Schema({
    _id: {
        type: String,
        default: uuidv4
    },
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
}, {
    _id: false
});

module.exports = mongoose.model('Milestone', milestoneSchema);
