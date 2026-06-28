const mongoose = require('mongoose');

const healthInsightSchema = new mongoose.Schema({
    childId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Child',
        required: true
    },
    flags: [{
        flagType: String,
        title: String,
        message: String,
        severity: {
            type: String,
            enum: ['low', 'medium', 'high']
        },
        actionLabel: String,
        sourceText: String,
        sourceUrl: String
    }],
    positiveSignals: [{
        icon: String,
        title: String,
        message: String
    }],
    healthScore: {
        overall: Number,
        breakdown: {
            sleep: Number,
            feeding: Number,
            growth: Number,
            symptoms: Number,
            logging: Number
        },
        scoreSummary: String
    },
    noFlagsMessage: {
        type: String
    },
    introMessage: {
        type: String
    },
    completionMessage: {
        type: String
    },
    insightDate: {
        type: Date,
        default: Date.now
    },
    generatedAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

healthInsightSchema.index({ childId: 1, insightDate: -1 });

module.exports = mongoose.model('HealthInsight', healthInsightSchema);
