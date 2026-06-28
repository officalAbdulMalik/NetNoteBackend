const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    childId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Child'
    },
    category: {
        type: String,
        required: true,
        enum: ['vaccine', 'aiFlag', 'caregiverActivity', 'milestone', 'system', 'appointment']
    },
    title: {
        type: String,
        required: true,
        trim: true
    },
    subtitle: {
        type: String,
        trim: true
    },
    isRead: {
        type: Boolean,
        default: false
    },
    actions: [{
        label: String,
        actionType: String, // e.g., 'view_schedule', 'log_milestone'
        payload: mongoose.Schema.Types.Mixed
    }],
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: false
});

// Index for performance
notificationSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
