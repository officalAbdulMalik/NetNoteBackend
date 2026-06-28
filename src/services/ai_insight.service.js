const { GoogleGenerativeAI } = require('@google/generative-ai');
const env = require('../config/env');

const DASHBOARD_MODEL_FALLBACKS = [
    'gemini-2.5-flash-lite',
    'gemini-2.5-flash'
];
const INSIGHT_MODEL_FALLBACKS = [
    'gemini-2.5-flash-lite',
    'gemini-2.5-flash'
];
const RETRYABLE_STATUS_CODES = new Set([429, 500, 503]);

const getModel = (modelName = INSIGHT_MODEL_FALLBACKS[0]) => {
    if (!env.aiApiKey) {
        return null;
    }

    const genAI = new GoogleGenerativeAI(env.aiApiKey);
    return genAI.getGenerativeModel({ model: modelName });
};

const cleanJsonResponse = (text) => (
    text.replace(/```json/g, '').replace(/```/g, '').trim()
);

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const getStatusCode = (error) => (
    error?.status ||
    error?.code ||
    error?.response?.status ||
    error?.cause?.status ||
    null
);

const getErrorMessage = (error) => (
    error?.message ||
    error?.errorDetails?.message ||
    'Unknown AI error'
);

const summarizeAiPayload = (prompt) => ({
    promptChars: prompt.length
});

const runJsonPrompt = async ({ prompt, label, modelNames = INSIGHT_MODEL_FALLBACKS }) => {
    const startedAt = Date.now();
    try {
        if (!env.aiApiKey) {
            console.error(`[${label}] AIAPI_KEY is not configured`);
            return null;
        }

        const attempts = [];
        console.log(`[${label}] starting AI generation`, {
            models: modelNames,
            ...summarizeAiPayload(prompt)
        });

        for (const modelName of modelNames) {
            const model = getModel(modelName);
            if (!model) {
                continue;
            }

            for (let attempt = 1; attempt <= 2; attempt += 1) {
                console.log(`[${label}] attempting model`, {
                    modelName,
                    attempt
                });
                try {
                    const attemptStartedAt = Date.now();
                    const result = await model.generateContent(prompt);
                    const response = await result.response;

                    if (response.error) {
                        const statusCode = getStatusCode(response.error);
                        const message = getErrorMessage(response.error);
                        attempts.push({ modelName, attempt, statusCode, message });
                        console.log(`[${label}] model response error`, {
                            modelName,
                            attempt,
                            statusCode,
                            message
                        });

                        if (RETRYABLE_STATUS_CODES.has(statusCode) && attempt < 2) {
                            await delay(400 * attempt);
                            continue;
                        }
                        break;
                    }

                    const text = cleanJsonResponse(response.text() || '');
                    if (!text) {
                        console.error(`[${label}] empty response from AI for model ${modelName}`);
                        break;
                    }

                    const parsed = JSON.parse(text);
                    console.log(`[${label}] AI generation succeeded`, {
                        modelName,
                        attempt,
                        elapsedMs: Date.now() - attemptStartedAt,
                        totalElapsedMs: Date.now() - startedAt
                    });
                    return parsed;
                } catch (error) {
                    const statusCode = getStatusCode(error);
                    const message = getErrorMessage(error);
                    attempts.push({ modelName, attempt, statusCode, message });
                    console.log(`[${label}] model attempt failed`, {
                        modelName,
                        attempt,
                        statusCode,
                        message
                    });

                    if (RETRYABLE_STATUS_CODES.has(statusCode) && attempt < 2) {
                        await delay(400 * attempt);
                        continue;
                    }
                    break;
                }
            }
        }

        console.error(`[${label}] all AI model attempts failed: ${JSON.stringify(attempts)}`);
        return null;
    } catch (error) {
        console.error(`[${label}] error:`, error.message);
        return null;
    } finally {
        console.log(`[${label}] finished AI generation`, {
            totalElapsedMs: Date.now() - startedAt
        });
    }
};

const getChildAgeDetails = (dateOfBirth) => {
    const diffMs = Date.now() - new Date(dateOfBirth).getTime();
    const days = Math.max(0, Math.floor(diffMs / (24 * 60 * 60 * 1000)));
    const weeks = Math.floor(days / 7);
    const months = Math.floor(days / 30.44);

    return { days, weeks, months };
};

const countLogsByCategory = (logs = []) => logs.reduce((acc, log) => {
    acc[log.category] = (acc[log.category] || 0) + 1;
    return acc;
}, {});

const buildChildSnapshot = ({ child, logs = [], appointments = [], latestGrowth = null, milestoneProgress = null, latestInsight = null }) => {
    const age = getChildAgeDetails(child.dateOfBirth);
    const categoryCounts = countLogsByCategory(logs);
    const validGrowthHeight = latestGrowth?.height ?? child.birthHeight ?? null;
    const validGrowthWeight = latestGrowth?.weight ?? child.birthWeightKg ?? null;

    return {
        child: {
            id: child._id,
            name: child.name,
            gender: child.gender || null,
            dateOfBirth: child.dateOfBirth,
            ageDays: age.days,
            ageWeeks: age.weeks,
            ageMonths: age.months,
            scheduleRegion: child.scheduleRegion || 'who',
            birthWeightKg: child.birthWeightKg ?? null,
            birthHeight: child.birthHeight ?? null,
            weightUnit: child.weightUnit || 'KG',
            heightUnit: child.heightUnit || 'CM',
            healthNotes: child.healthNotes || ''
        },
        latestGrowth: latestGrowth ? {
            height: validGrowthHeight,
            weight: validGrowthWeight,
            loggedAt: latestGrowth.loggedAt || child.createdAt || null
        } : null,
        logsSummary: {
            totalLogs: logs.length,
            categoryCounts,
            lastLoggedAt: logs[0]?.loggedAt || null,
            recentLogs: logs.slice(0, 12).map((log) => ({
                category: log.category,
                loggedAt: log.loggedAt,
                details: log.details,
                notes: log.notes || ''
            }))
        },
        appointments: appointments.slice(0, 5).map((appointment) => ({
            title: appointment.title,
            type: appointment.type,
            dateTime: appointment.dateTime,
            status: appointment.status
        })),
        milestoneProgress: milestoneProgress ? {
            total: milestoneProgress.total,
            completed: milestoneProgress.completed,
            percentage: milestoneProgress.percentage,
            nextMilestone: milestoneProgress.nextMilestone ? {
                id: milestoneProgress.nextMilestone._id,
                title: milestoneProgress.nextMilestone.title,
                category: milestoneProgress.nextMilestone.category,
                description: milestoneProgress.nextMilestone.description,
                minAgeMonths: milestoneProgress.nextMilestone.minAgeMonths,
                maxAgeMonths: milestoneProgress.nextMilestone.maxAgeMonths
            } : null
        } : null,
        latestInsight: latestInsight ? {
            scoreSummary: latestInsight.healthScore?.scoreSummary || null,
            overallScore: latestInsight.healthScore?.overall ?? null,
            flags: latestInsight.flags || [],
            noFlagsMessage: latestInsight.noFlagsMessage || null
        } : null
    };
};

const growthLooksUnusual = (latestGrowth) => Boolean(
    (latestGrowth?.weight && latestGrowth.weight > 30) ||
    (latestGrowth?.height && latestGrowth.height > 120)
);

const toPossessive = (name = 'Your baby') => (
    name.endsWith('s') ? `${name}'` : `${name}'s`
);

const buildFallbackSmartInsight = (snapshot) => {
    const { child, logsSummary, latestGrowth, latestInsight } = snapshot;
    const childName = child.name || 'Your baby';
    const childPossessive = toPossessive(childName);

    if (growthLooksUnusual(latestGrowth)) {
        return {
            title: 'Check growth units',
            message: `${childPossessive} latest growth entry looks much higher than expected for a baby. Please review the height, weight, and unit before relying on growth-based insights.`,
            actionLabel: 'Review growth',
            tone: 'gentle_alert'
        };
    }

    if (!logsSummary.totalLogs) {
        return {
            title: 'Start your first logs',
            message: `${childName} is ${child.ageWeeks} week${child.ageWeeks === 1 ? '' : 's'} old. Start with feeding, sleep, and diaper logs so NestNote can learn your baby's routine and give more personalized guidance.`,
            actionLabel: 'Log activity',
            tone: 'encouraging'
        };
    }

    return {
        title: 'A healthy start',
        message: latestInsight?.scoreSummary || `${childName} has ${logsSummary.totalLogs} recent log${logsSummary.totalLogs === 1 ? '' : 's'} recorded. Keep logging consistently so we can spot helpful patterns over time.`,
        actionLabel: 'View insights',
        tone: 'supportive'
    };
};

const buildFallbackMilestone = (snapshot) => {
    const { child, milestoneProgress, appointments, logsSummary, latestGrowth } = snapshot;
    const baseMilestone = milestoneProgress?.nextMilestone;
    const hasUpcomingAppointment = appointments.some((appointment) => (
        appointment.dateTime && new Date(appointment.dateTime).getTime() > Date.now()
    ));
    const hasUnusualGrowth = growthLooksUnusual(latestGrowth);

    const tasks = [];

    if (!logsSummary.categoryCounts.growth || hasUnusualGrowth) {
        tasks.push({
            id: 'confirm-growth-metrics',
            title: 'Confirm height and weight',
            description: 'Review the latest growth values and units to make sure future insights are based on accurate measurements.',
            status: 'pending'
        });
    }

    if (!hasUpcomingAppointment && child.ageWeeks <= 8) {
        tasks.push({
            id: 'schedule-first-appointment',
            title: 'Schedule the first appointment',
            description: 'Book the next pediatric check-in so growth, feeding, and early questions can be reviewed.',
            status: 'pending'
        });
    }

    if (!logsSummary.categoryCounts.feeding) {
        tasks.push({
            id: 'start-feeding-logs',
            title: 'Log a full day of feeds',
            description: 'Capture feed times and amounts for one day to build a clearer feeding pattern.',
            status: 'pending'
        });
    }

    if (!logsSummary.categoryCounts.sleep) {
        tasks.push({
            id: 'start-sleep-logs',
            title: 'Track sleep today',
            description: 'Add naps and overnight sleep so NestNote can start recognizing rest patterns.',
            status: 'pending'
        });
    }

    return {
        milestoneId: baseMilestone?.id || null,
        title: baseMilestone?.title || 'Build a strong first-week routine',
        category: baseMilestone?.category || 'Care routine',
        summary: baseMilestone?.description || 'A few small tracking habits now will unlock better milestone and health guidance.',
        ageWindow: baseMilestone ? {
            minAgeMonths: baseMilestone.minAgeMonths,
            maxAgeMonths: baseMilestone.maxAgeMonths
        } : null,
        progressPercentage: 0,
        tasks: tasks.slice(0, 3),
        generatedFrom: 'fallback'
    };
};

const buildFallbackDashboardCards = (snapshot) => ({
    smartInsight: buildFallbackSmartInsight(snapshot),
    nextMilestone: buildFallbackMilestone(snapshot)
});

/**
 * Generate AI insights based on child logs and appointments.
 * @param {Array} logs - Recent activity logs.
 * @param {Array} appointments - Upcoming or recent appointments.
 * @param {Object} child - Child information (name, age, etc.).
 * @returns {Promise<Object>} - Structured insight data.
 */
const generateChildInsights = async (logs, appointments, child) => {
    try {
        const age = getChildAgeDetails(child.dateOfBirth);
        const latestGrowthLog = logs.find((log) => log.category === 'growth');
        const latestWeight = latestGrowthLog?.details?.weight ?? child.birthWeightKg ?? null;
        const latestHeight = latestGrowthLog?.details?.height ?? child.birthHeight ?? null;

        const prompt = `
You are a pediatric health assistant embedded in NestNote,
a baby health tracker app. Your job is to analyze a baby's
recent activity logs and identify patterns that a parent
should be aware of or discuss with their pediatrician.
YOUR ROLE : 
- You are NOT a doctor. Never diagnose.
- You are a pattern-spotter. You notice trends in logged data
  and surface them calmly for the parent.
- You are always calm, warm, and reassuring — never alarming.
- You speak to exhausted parents. Be concise and human.
- Every flag must cite a real source (AAP, WHO, CDC).
- If data looks normal — say so. Parents need reassurance
  as much as they need alerts.
FLAG RULES
Only flag something if:
  - The pattern is genuinely notable for the baby's age
  - It has lasted long enough to be meaningful (not a single event)
  - A pediatrician would want to know about it

Do NOT flag:
  - Normal newborn behaviour (frequent feeding, irregular sleep)
  - Single isolated events (one missed nap, one skipped feed)
  - Things the parent cannot act on
  - Anything that would cause unnecessary panic

Severity levels:
  - "low"    → informational, mention at next routine visit
  - "medium" → worth scheduling a check — not urgent
  - "high",


            Child Information: {
            Name: ${child.name}
            Age: ${age.months} months
            Recent Logs: ${JSON.stringify(logs.map(l => ({ category: l.category, details: l.details, loggedAt: l.loggedAt, notes: l.notes })))}
            Appointments: ${JSON.stringify(appointments.map(a => ({ title: a.title, type: a.type, dateTime: a.dateTime, status: a.status })))}
            Height : ${latestHeight}
            Weight : ${latestWeight}
            }

           OUTPUT FORMAT
            Respond ONLY with valid JSON. No preamble. No markdown.
            {
  "flags": [
    {
      "flagType": "weight_stagnation",
      "title": "Sofia's weight gain has slowed",
      "message": "Sofia's weight hasn't changed much in the last 38 days. At 6 months, babies typically gain 400–500g per month — worth mentioning at her upcoming checkup on March 19.",
      "severity": "medium",
      "actionLabel": "Add to visit prep",
      "sourceText": "AAP infant growth guidelines 2024",
      "sourceUrl": "https://www.aap.org/en/patient-care/newborn-and-infant-nutrition/infant-weight-gain/"
    },
    {
      "flagType": "appointment_approaching",
      "title": "Vaccine appointment in 3 days",
      "message": "Sofia's 6-month vaccine appointment is on March 17. Make sure she's feeling well before going.",
      "severity": "low",
      "actionLabel": "View appointment",
      "sourceText": null,
      "sourceUrl": null
    }
  ],
  "positiveSignals": [
    {
      "icon": "feeding",
      "title": "Feeding is consistent",
      "message": "Sofia has been feeding 8–10 times per day — right on track for 6 months."
    },
    {
      "icon": "sleep",
      "title": "Sleep is improving",
      "message": "Total sleep is up 1.2 hours compared to last week. Your bedtime routine is working."
    }
  ],
  "healthScore": {
    "overall": 7.8,
    "breakdown": {
      "sleep": 8.5,
      "feeding": 8.8,
      "growth": 6.2,
      "symptoms": 7.5,
      "logging": 7.8
    },
    "scoreSummary": "Sofia is doing well overall. The main thing to watch is weight — try logging every 2 weeks."
  },
  "noFlagsMessage": null
}
RULES FOR OUTPUT:
- introMessage: 2 sentences max. Warm, not alarming.
  Mention the baby's name and age naturally.
- All section titles: max 6 words.
- All section subtitles: 1 sentence. Actionable.
- notSureMessage: reassuring. Parents often don't remember.
- completionMessage: positive, forward-looking.
- If no unknown vaccines: omit unknownSectionTitle
  and unknownSectionSubtitle fields.
- If no overdue vaccines: omit those fields.
- Never use medical jargon.
- Never say "WARNING", "URGENT", or "CRITICAL".
        `;

        return await runJsonPrompt({
            prompt,
            label: 'generateChildInsights',
            modelNames: INSIGHT_MODEL_FALLBACKS
        });
    } catch (error) {
        console.error('[generateChildInsights] error:', error.message);
        return null;
    }
};

const generateDashboardCards = async ({ child, logs = [], appointments = [], latestGrowth = null, milestoneProgress = null, latestInsight = null }) => {
    const snapshot = buildChildSnapshot({
        child,
        logs,
        appointments,
        latestGrowth,
        milestoneProgress,
        latestInsight
    });

    const fallback = buildFallbackDashboardCards(snapshot);
    if (!env.aiApiKey) {
        return fallback;
    }

    const prompt = `
You are the NestNote home screen assistant.
Generate a short smart insight and a practical next milestone card for a parent of a baby.

IMPORTANT RULES:
- You are not a doctor and must not diagnose.
- Be calm, warm, concrete, and helpful.
- Use the baby's exact context from the JSON below.
- If height or weight values look unrealistic for an infant, do not treat them as true health facts. Instead, gently ask the parent to confirm the measurement and unit.
- The milestone card should feel like a short action plan with 2 or 3 tasks.
- Keep all copy mobile-friendly and concise.
- Respond only with valid JSON.

INPUT:
${JSON.stringify(snapshot)}

OUTPUT:
{
  "smartInsight": {
    "title": "max 5 words",
    "message": "2-3 short sentences",
    "actionLabel": "1-3 words",
    "tone": "encouraging | supportive | gentle_alert"
  },
  "nextMilestone": {
    "milestoneId": "string or null",
    "title": "short title",
    "category": "short category",
    "summary": "1-2 short sentences",
    "ageWindow": {
      "minAgeMonths": 0,
      "maxAgeMonths": 1
    },
    "progressPercentage": 0,
    "tasks": [
      {
        "id": "short-kebab-id",
        "title": "task title",
        "description": "one sentence",
        "status": "pending"
      }
    ]
  }
}
`;

    const aiCards = await runJsonPrompt({
        prompt,
        label: 'generateDashboardCards',
        modelNames: DASHBOARD_MODEL_FALLBACKS
    });

    if (!aiCards?.smartInsight || !aiCards?.nextMilestone || !Array.isArray(aiCards.nextMilestone.tasks)) {
        return fallback;
    }

    const hasUnusualGrowth = growthLooksUnusual(snapshot.latestGrowth);
    const normalizedTasks = aiCards.nextMilestone.tasks.slice(0, 3).map((task, index) => ({
        id: task.id || `task-${index + 1}`,
        title: task.title,
        description: task.description,
        status: task.status || 'pending'
    }));

    if (hasUnusualGrowth && !normalizedTasks.some((task) => task.id === 'confirm-growth-metrics')) {
        normalizedTasks.unshift({
            id: 'confirm-growth-metrics',
            title: 'Confirm height and weight',
            description: 'Review the latest growth values and units to make sure future insights are based on accurate measurements.',
            status: 'pending'
        });
    }

    return {
        smartInsight: {
            ...fallback.smartInsight,
            ...aiCards.smartInsight,
            ...(hasUnusualGrowth ? fallback.smartInsight : {})
        },
        nextMilestone: {
            ...fallback.nextMilestone,
            ...aiCards.nextMilestone,
            progressPercentage: typeof aiCards.nextMilestone.progressPercentage === 'number'
                ? aiCards.nextMilestone.progressPercentage
                : fallback.nextMilestone.progressPercentage,
            tasks: normalizedTasks.slice(0, 3),
            generatedFrom: 'gemini-2.5-flash-lite'
        }
    };
};

const HEALTH_SCREEN_BREAKDOWN = [
    { key: 'sleep', label: 'Sleep' },
    { key: 'feeding', label: 'Feeding' },
    { key: 'growth', label: 'Growth' },
    { key: 'milestones', label: 'Milestones' },
    { key: 'healthLogs', label: 'Health logs' }
];

const HEALTH_SCREEN_DISCLAIMER = 'Not a medical diagnosis · Always consult your pediatrician';

const clampScore = (value, fallback = 7) => {
    const num = Number(value);
    if (!Number.isFinite(num)) return fallback;
    return Math.round(Math.min(10, Math.max(0, num)) * 10) / 10;
};

const ratingForScore = (score) => {
    if (score >= 9) return 'Excellent';
    if (score >= 7.5) return 'Good';
    if (score >= 6) return 'Fair';
    if (score >= 4) return 'Needs attention';
    return 'Needs review';
};

const formatShortDate = (date = new Date()) => new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric'
});

/**
 * Build a deterministic fallback for the AI health insights screen so the API
 * always returns the two cards even when Gemini is unavailable.
 */
const buildFallbackHealthScreen = (digest) => {
    const childName = digest.child?.name || 'Your baby';
    const breakdown = HEALTH_SCREEN_BREAKDOWN.map(({ key, label }) => ({
        key,
        label,
        score: clampScore(digest.heuristicScores?.[key], 7)
    }));
    const overall = clampScore(
        breakdown.reduce((sum, item) => sum + item.score, 0) / breakdown.length,
        7
    );
    const upcomingTitle = digest.upcomingAppointment?.title;
    const upcomingDate = digest.upcomingAppointment?.dateTime
        ? formatShortDate(digest.upcomingAppointment.dateTime)
        : null;

    return {
        period: {
            childName,
            rangeLabel: 'last 30 days'
        },
        aiSummary: {
            label: 'AI SUMMARY',
            dateLabel: formatShortDate(),
            headline: `${childName} is developing well overall.`,
            body: digest.totalLogs
                ? `${childName} has ${digest.totalLogs} logs in the last 30 days. Keep logging consistently so NestNote can surface clearer patterns.`
                : `Start logging feeding, sleep, and growth so NestNote can build ${childName}'s health picture.`,
            cta: {
                label: upcomingTitle ? 'Review visit prep' : 'View insights',
                action: digest.upcomingAppointment ? 'visit_prep' : 'view_insights',
                appointmentId: digest.upcomingAppointment?.id || null
            }
        },
        healthScore: {
            overall,
            max: 10,
            rating: ratingForScore(overall),
            basis: 'Based on logs, milestones, growth',
            breakdown,
            disclaimer: HEALTH_SCREEN_DISCLAIMER
        }
    };
};

/**
 * Generate the AI Health Insights screen (AI summary + overall health score)
 * from a 30-day statistics digest for the currently selected baby.
 * @param {Object} digest - Output of buildHealthDigest in aiHealthScreen.service.
 * @returns {Promise<Object>} - { period, aiSummary, healthScore }
 */
const generateHealthScreenCards = async (digest) => {
    const fallback = buildFallbackHealthScreen(digest);
    if (!env.aiApiKey) {
        return fallback;
    }

    const prompt = `
You are the NestNote "AI health insights" screen assistant.
You produce two cards for the parent of a baby, based on the last 30 days of tracked data:
1. An "AI summary" card — a warm, plain-language overview.
2. An "Overall health score" card — a 0-10 score plus a breakdown across 5 areas.

IMPORTANT RULES:
- You are NOT a doctor. Never diagnose. Never use the words WARNING, URGENT, or CRITICAL.
- Be calm, warm, concrete, and concise. Speak to a tired parent.
- Use the baby's real name and real numbers from the JSON below.
- Scores are 0-10 with one decimal. Higher is better.
- The breakdown MUST contain exactly these 5 keys: sleep, feeding, growth, milestones, healthLogs.
- "overall" should roughly reflect the breakdown, weighted by what matters most for the baby's age.
- If a growth or measurement value looks unrealistic for an infant, lower the growth score and gently mention confirming the measurement instead of treating it as fact.
- The summary headline is max 6 words. The body is 2-3 short sentences and should call out one area that needs attention if any.
- If there is an upcoming appointment, the body may reference it by its short date, and the CTA should be "Review visit prep".
- Respond ONLY with valid JSON. No markdown, no preamble.

INPUT:
${JSON.stringify(digest)}

OUTPUT FORMAT (valid JSON only):
{
  "aiSummary": {
    "headline": "max 6 words, e.g. Sofia is developing well overall.",
    "body": "2-3 short sentences",
    "cta": {
      "label": "Review visit prep | View insights",
      "action": "visit_prep | view_insights"
    }
  },
  "healthScore": {
    "overall": 8.2,
    "rating": "Excellent | Good | Fair | Needs attention",
    "breakdown": {
      "sleep": 8.5,
      "feeding": 8.8,
      "growth": 6.2,
      "milestones": 8.0,
      "healthLogs": 7.8
    },
    "scoreSummary": "one short sentence on the main thing to watch"
  }
}
`;

    const ai = await runJsonPrompt({
        prompt,
        label: 'generateHealthScreenCards',
        modelNames: INSIGHT_MODEL_FALLBACKS
    });

    if (!ai?.aiSummary || !ai?.healthScore?.breakdown) {
        return fallback;
    }

    const breakdown = HEALTH_SCREEN_BREAKDOWN.map(({ key, label }) => ({
        key,
        label,
        score: clampScore(ai.healthScore.breakdown[key], fallback.healthScore.breakdown.find((b) => b.key === key)?.score ?? 7)
    }));
    const overall = clampScore(
        ai.healthScore.overall,
        breakdown.reduce((sum, item) => sum + item.score, 0) / breakdown.length
    );
    const action = ai.aiSummary.cta?.action === 'visit_prep' && digest.upcomingAppointment
        ? 'visit_prep'
        : (ai.aiSummary.cta?.action || fallback.aiSummary.cta.action);

    return {
        period: fallback.period,
        aiSummary: {
            label: 'AI SUMMARY',
            dateLabel: formatShortDate(),
            headline: ai.aiSummary.headline || fallback.aiSummary.headline,
            body: ai.aiSummary.body || fallback.aiSummary.body,
            cta: {
                label: ai.aiSummary.cta?.label || fallback.aiSummary.cta.label,
                action,
                appointmentId: action === 'visit_prep' ? (digest.upcomingAppointment?.id || null) : null
            }
        },
        healthScore: {
            overall,
            max: 10,
            rating: ai.healthScore.rating || ratingForScore(overall),
            basis: 'Based on logs, milestones, growth',
            breakdown,
            scoreSummary: ai.healthScore.scoreSummary || null,
            disclaimer: HEALTH_SCREEN_DISCLAIMER
        },
        generatedFrom: INSIGHT_MODEL_FALLBACKS[0]
    };
};

/**
 * Generate a weekly digest for the baby.
 */
const generateWeeklyDigestAI = async (baby, weekSummary, upcomingThisWeek) => {
    try {
        if (!env.aiApiKey) return null;

        const prompt = `
SYSTEM PROMPT:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
You are a warm, friendly weekly digest writer for NestNote.
Every Sunday you write a short human summary of a baby's
past 7 days of logged activity for their parent to read.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
YOUR ROLE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
- Write like a caring friend, not a medical report.
- Always lead with something positive.
- Be specific — reference actual numbers from the logs.
- Keep it short. 3–4 sentences for the main summary.
- End with one forward-looking note about the coming week.
  If there is an upcoming appointment the parent logged,
  mention it here.
- Tone: warm, encouraging, human. Never clinical.
- Never mention vaccines or schedules the parent didn't
  log themselves. Only reference actual app entries.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
INPUT FORMAT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
{
  "baby": ${JSON.stringify(baby)},
  "weekSummary": ${JSON.stringify(weekSummary)},
  "upcomingThisWeek": ${JSON.stringify(upcomingThisWeek)},
  "currentDate": "${new Date().toISOString()}"
}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
OUTPUT FORMAT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Respond ONLY with valid JSON.
No markdown. No preamble. No explanation outside JSON.
{
  "headline": "A milestone week for Sofia 🎉",
  "summary": "Sofia had a big week — she sat without support for the first time on Wednesday! Sleep was also up by over an hour compared to last week, which means your bedtime routine is clearly working. She had one mild fever that resolved on its own, so keep an eye on that this week.",
  "highlights": [
    { "icon": "milestone", "text": "Sat without support for the first time" },
    { "icon": "sleep", "text": "Sleep up 1.2 hours vs last week" },
    { "icon": "feeding", "text": "8 feeds/day — consistent and on track" }
  ],
STRICT OUTPUT RULES:
- headline: max 8 words. Specific, warm, emoji optional.
- summary: 2–4 sentences. Must lead with a positive.
  Reference actual numbers from the input data.
- highlights: 2–4 items.
  icon: MUST be one of "feeding", "sleep", "growth",
  "milestone", "symptom", "appointment", "caregiver", "activity"
- lookingAhead: 1–2 sentences about the coming week.
- caregiverNote: only include if 2+ caregivers logged
  entries this week. Omit the field entirely if only one.
        `;

        return await runJsonPrompt({
            prompt,
            label: 'generateWeeklyDigestAI',
            modelNames: INSIGHT_MODEL_FALLBACKS
        });
    } catch (error) {
        console.error('[generateWeeklyDigestAI] error:', error.message);
        return null;
    }
};

/**
 * Generate visit preparation questions for an appointment.
 */
const generateVisitPrepAI = async (child, logs, appointment) => {
    try {
        if (!env.aiApiKey) return null;

        const prompt = `
SYSTEM PROMPT:
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
You are a pediatric visit preparation assistant for NestNote.
Your goal is to help parents prepare for their baby's upcoming
appointment by analyzing recent activity logs.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
YOUR ROLE
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
- Identify trends, concerns, or milestones in the logs that deserve discussion.
- Generate 3-5 specific questions for the parent to ask the doctor.
- Generate 2-3 summary items (label/value) highlighting key data trends.
- Tone: helpful, proactive, and concise.
- Reference actual log data in your questions.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
INPUT FORMAT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
{
  "child": ${JSON.stringify(child)},
  "appointment": ${JSON.stringify(appointment)},
  "recentLogs": ${JSON.stringify(logs.slice(0, 20))}
}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
OUTPUT FORMAT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Respond ONLY with valid JSON.
{
  "description": "Based on ${child.name}'s last 30 days of logs...",
  "questions": [
    { "text": "Sofia's weight gain seems slower this month. Is this normal for her age?", "isAiGenerated": true },
    ...
  ],
  "summaryItems": [
    { "label": "Weight", "value": "7.2kg", "valueColor": "neutral" },
    { "label": "Sleep", "value": "10.3h avg", "valueColor": "positive" }
  ]
}
        `;

        return await runJsonPrompt({
            prompt,
            label: 'generateVisitPrepAI',
            modelNames: INSIGHT_MODEL_FALLBACKS
        });
    } catch (error) {
        console.error('Error generating Visit Prep:', error);
        return null;
    }
};

module.exports = {
    generateChildInsights,
    generateDashboardCards,
    generateHealthScreenCards,
    generateWeeklyDigestAI,
    generateVisitPrepAI
};
