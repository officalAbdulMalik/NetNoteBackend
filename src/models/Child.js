const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const childSchema = new mongoose.Schema({
    _id: {
        type: String,
        default: uuidv4
    },
    createdBy: {
        type: String,
        ref: 'User',
        required: true
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    dateOfBirth: {
        type: Date,
        required: true
    },
    birthWeightKg: {
        type: Number
    },
    birthHeight: {
        type: Number
    },
    weightUnit: {
        type: String,
        enum: ['KG', 'LB'],
        default: 'KG'
    },
    heightUnit: {
        type: String,
        enum: ['CM', 'IN'],
        default: 'CM'
    },
    healthNotes: {
        type: String,
        trim: true
    },
    photoUrl: {
        type: String
    },
    gender: {
        type: String,
        enum: ['Boy', 'Girl', 'Other']
    },
    scheduleRegion: {
        type: String,
        default: 'who',
        enum: ['us', 'pk', 'gb', 'ae', 'who']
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

childSchema.virtual('ageInWeeks').get(function () {
    return Math.floor((Date.now() - this.dateOfBirth) / 604800000);
});

childSchema.pre('save', function (next) {
    this.updatedAt = Date.now();
    next();
});

module.exports = mongoose.model('Child', childSchema);
