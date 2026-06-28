const mongoose = require('mongoose');

const familyMemberSchema = new mongoose.Schema({
    childId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Child',
        required: true
    },
    userId: {
        type: mongoose.Schema.Types.ObjectId,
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
});

familyMemberSchema.index({ childId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('FamilyMember', familyMemberSchema);
