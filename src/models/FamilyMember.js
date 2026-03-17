const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const familyMemberSchema = new mongoose.Schema({
    _id: {
        type: String,
        default: uuidv4
    },
    childId: {
        type: String,
        ref: 'Child',
        required: true
    },
    userId: {
        type: String,
        ref: 'User',
        required: true
    },
    role: {
        type: String,
        enum: ['admin', 'contributor', 'viewer'],
        default: 'viewer'
    },
    isActive: {
        type: Boolean,
        default: true
    },
    joinedAt: {
        type: Date,
        default: Date.now
    }
}, {
    _id: false
});

familyMemberSchema.index({ childId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('FamilyMember', familyMemberSchema);
