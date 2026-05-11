const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const visitPrepSchema = new mongoose.Schema({
    _id: {
        type: String,
        default: uuidv4
    },
    appointmentId: {
        type: String,
        ref: 'Appointment',
        required: true,
        unique: true
    },
    childId: {
        type: String,
        ref: 'Child',
        required: true
    },
    questions: [{
        text: String,
        isChecked: { type: Boolean, default: false },
        isAiGenerated: { type: Boolean, default: false }
    }],
    summaryItems: [{
        label: String,
        value: String,
        valueColor: String // e.g., for highlighting pending vaccines
    }],
    description: String, // e.g., "Based on Sofia's last 42 days of logs..."
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    _id: false,
    timestamps: false
});

visitPrepSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('VisitPrep', visitPrepSchema);
