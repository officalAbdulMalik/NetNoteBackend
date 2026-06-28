const mongoose = require('mongoose');
const crypto = require('crypto');

const caregiverInviteSchema = new mongoose.Schema({
    childId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Child',
        required: true
    },
    invitedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    email: {
        type: String,
        required: true,
        lowercase: true
    },
    role: {
        type: String,
        enum: ['admin', 'contributor', 'viewer'],
        required: true
    },
    token: {
        type: String,
        unique: true,
        default: () => crypto.randomBytes(32).toString('hex')
    },
    status: {
        type: String,
        enum: ['pending', 'accepted', 'rejected', 'expired', 'cancelled'],
        default: 'pending'
    },
    expiresAt: {
        type: Date,
        default: () => new Date(Date.now() + 72 * 60 * 60 * 1000)
    },
    acceptedAt: {
        type: Date
    },
    rejectedAt: {
        type: Date
    },
    updatedAt: {
        type: Date,
        default: Date.now
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

caregiverInviteSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model('CaregiverInvite', caregiverInviteSchema);
