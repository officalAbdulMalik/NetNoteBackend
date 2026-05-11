const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const appointmentSchema = new mongoose.Schema({
    _id: {
        type: String,
        default: uuidv4
    },
    childId: {
        type: String,
        ref: 'Child',
        required: true
    },
    createdBy: {
        type: String,
        ref: 'User',
        required: true
    },
    type: {
        type: String,
        required: true,
        enum: ['doctorVisit', 'vaccine', 'other'],
        default: 'doctorVisit'
    },
    dateTime: {
        type: Date,
        required: true
    },
    doctorName: {
        type: String,
        trim: true
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    location: {
        type: String,
        trim: true
    },
    notes: {
        type: String,
        trim: true
    },
    remind1Day: {
        type: Boolean,
        default: false
    },
    remind1Week: {
        type: Boolean,
        default: true
    },
    remind3Days: {
        type: Boolean,
        default: true
    },
    notifyCoParent: {
        type: Boolean,
        default: true
    },
    aiVisitPrep: {
        type: Boolean,
        default: true
    },
    status: {
        type: String,
        enum: ['scheduled', 'completed', 'cancelled'],
        default: 'scheduled'
    },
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

appointmentSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

// Index for performance
appointmentSchema.index({ childId: 1, dateTime: 1 });

// Virtual for Visit Prep
appointmentSchema.virtual('visitPrep', {
    ref: 'VisitPrep',
    localField: '_id',
    foreignField: 'appointmentId',
    justOne: true
});

// Ensure virtuals are included in JSON and Object
appointmentSchema.set('toJSON', { virtuals: true });
appointmentSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Appointment', appointmentSchema);
