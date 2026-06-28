const mongoose = require('mongoose');

const vaccineSchema = new mongoose.Schema({
    childId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Child',
        required: true
    },
    vaccineName: {
        type: String,
        required: true
    },
    dose: {
        type: String
    },
    period: {
        type: String
    },
    status: {
        type: String,
        enum: ['scheduled', 'given', 'overdue', 'unknown'],
        default: 'scheduled'
    },
    dueDate: {
        type: Date
    },
    givenDate: {
        type: Date
    },
    clinicName: {
        type: String
    },
    batchNumber: {
        type: String
    },
    reactionNotes: {
        type: String
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

vaccineSchema.index({ childId: 1, status: 1 });

module.exports = mongoose.model('Vaccine', vaccineSchema);
