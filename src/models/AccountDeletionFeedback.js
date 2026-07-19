const mongoose = require('mongoose');

// Captured just before an account is permanently deleted so the product team
// can understand why people leave. Intentionally holds no PII beyond the
// (soon-to-be-orphaned) user id — the account and all its data are removed
// immediately after this document is written.
const accountDeletionFeedbackSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        index: true
    },
    reason: {
        type: String,
        enum: [
            'not_useful',
            'too_complicated',
            'missing_features',
            'privacy_concerns',
            'switched_app',
            'no_longer_needed',
            'other'
        ],
        default: 'other'
    },
    details: {
        type: String,
        maxlength: 1000,
        trim: true
    }
}, {
    timestamps: true
});

module.exports = mongoose.model('AccountDeletionFeedback', accountDeletionFeedbackSchema);
