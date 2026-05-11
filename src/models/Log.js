const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const logSchema = new mongoose.Schema({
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
    category: {
        type: String,
        required: true,
        enum: [
            'feeding',
            'sleep',
            'diaper',
            'meds',
            'symptom',
            'milestone',
            'growth',
            'hygiene',
            'bottle',
            'pump',
            'vaccine',
            'milestone',
            'walking',
            'playtime',
            'teath',
            'growth',
            'meds',
        ]
    },
    details: {
        // Feeding
        startTime: Date,
        endTime: Date,
        amount: Number,
        logTime: Date,
        unit: {
            type: String,
            enum: ['oz', 'ml']
        },
        teethStatus: {
            type: String,
            enum: ['Done', 'Partial', 'Refused']
        },
        type: {
            type: String, // Breast, Formula, Bottle, etc.
        },
        side: {
            type: String,
            enum: ['Left', 'Right', 'Both']
        },

        // Sleep
        quality: {
            type: String,
            enum: ['Restless', 'Good', 'Deep']
        },
        location: {
            type: String,
            enum: ['Crib', 'Bed', 'Car', 'Stroller']
        },

        // Diaper
        diaperType: {
            type: String,
            enum: ['Wet', 'Dirty', 'Both']
        },
        consistency: {
            type: String,
            enum: ['Hard', 'Normal', 'Soft']
        },

        // Meds
        medName: String,
        dosage: String,

        // Symptom
        severity: {
            type: Number,
            min: 0,
            max: 1
        },
        symptoms: [String],

        // Milestone
        milestone: String,

        // Growth
        weight: Number, // lbs or kg
        height: Number, // in or cm

        // Hygiene
        status: {
            type: String,
            enum: ['Done', 'Partial', 'Refused']
        },

        // Bottle inherits from Feeding or is separate
        // Already covered by amount, unit, type, startTime, endTime

        // Pump
        leftAmount: Number,
        rightAmount: Number,
        totalAmount: Number
    },
    notes: {
        type: String,
        trim: true
    },
    loggedAt: {
        type: Date,
        default: Date.now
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

logSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

// Index for performance
logSchema.index({ childId: 1, loggedAt: -1 });
logSchema.index({ category: 1 });

module.exports = mongoose.model('Log', logSchema);
