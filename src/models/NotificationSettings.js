const mongoose = require('mongoose');

const notificationSettingsSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },
    vaccineReminders: {
        twoWeeksBefore: { type: Boolean, default: true },
        threeDaysBefore: { type: Boolean, default: true },
        dayOfAppt: { type: Boolean, default: true },
        overdueAlert: { type: Boolean, default: true }
    },
    doctorAppointments: {
        oneWeekBefore: { type: Boolean, default: true },
        threeDaysBefore: { type: Boolean, default: true },
        aiQuestionsReady: { type: Boolean, default: true }
    },
    aiHealthFlags: {
        weightGrowthConcern: { type: Boolean, default: true },
        milestoneOverdue: { type: Boolean, default: true },
        recurringSymptoms: { type: Boolean, default: true },
        medicationConflict: { type: Boolean, default: true }
    },
    caregiverActivity: {
        logEntry: { type: Boolean, default: true },
        inviteAccepted: { type: Boolean, default: true }
    },
    milestonesInsights: {
        milestoneApproaching: { type: Boolean, default: true },
        weeklyHealthSummary: { type: Boolean, default: true },
        positiveSleepInsight: { type: Boolean, default: false }
    },
    notifyCaregiversToo: {
        vaccineDoctorReminders: { type: Boolean, default: true }
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('NotificationSettings', notificationSettingsSchema);
