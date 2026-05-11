const mongoose = require('mongoose');
const { v4: uuidv4 } = require('uuid');

const notificationSchema = new mongoose.Schema({
    _id: {
        type: String,
        default: uuidv4
    },
    userId: {
        type: String,
        ref: 'User',
        required: true
    },
    childId: {
        type: String,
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
    _id: false,
    timestamps: false
});

// Index for performance
notificationSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);
