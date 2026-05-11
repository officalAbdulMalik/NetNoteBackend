const { GoogleGenerativeAI } = require('@google/generative-ai');
const env = require('../config/env');

const genAI = new GoogleGenerativeAI(env.aiApiKey);
const model = genAI.getGenerativeModel({ model: 'gemini-flash-latest' });

/**
 * Generate AI insights based on child logs and appointments.
 * @param {Array} logs - Recent activity logs.
 * @param {Array} appointments - Upcoming or recent appointments.
 * @param {Object} child - Child information (name, age, etc.).
 * @returns {Promise<Object>} - Structured insight data.
 */
const generateChildInsights = async (logs, appointments, child) => {
    try {
        if (!env.aiApiKey) {
            console.error('AIAPI_KEY is not configured');
            return null;
        }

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
            Name: ${child.firstName} ${child.lastName}
            Age: ${Math.floor((Date.now() - child.dateOfBirth) / (30.44 * 24 * 60 * 60 * 1000))} months
            Recent Logs: ${JSON.stringify(logs.map(l => ({ category: l.category, details: l.details, loggedAt: l.loggedAt, notes: l.notes })))}
            Appointments: ${JSON.stringify(appointments.map(a => ({ title: a.title, type: a.type, dateTime: a.dateTime, status: a.status })))}
            Hight : ${child.height}
            Weight : ${child.weight}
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

        const result = await model.generateContent(prompt);
        const response = await result.response;
        let text = response.text();

        // Clean up markdown code blocks if present
        text = text.replace(/```json/g, '').replace(/```/g, '').trim();

        console.log('Gemini response:', text);

        try {
            return JSON.parse(text);
        } catch (parseError) {
            console.error('Failed to parse Gemini response:', text);
            return null;
        }
    } catch (error) {
        console.error('Error generating AI insights:', error);
        return null;
    }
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

        const result = await model.generateContent(prompt);
        const response = await result.response;
        let text = response.text();
        text = text.replace(/```json/g, '').replace(/```/g, '').trim();

        return JSON.parse(text);
    } catch (error) {
        console.error('Error generating Weekly Digest:', error);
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

        const result = await model.generateContent(prompt);
        const response = await result.response;
        let text = response.text();
        text = text.replace(/```json/g, '').replace(/```/g, '').trim();

        return JSON.parse(text);
    } catch (error) {
        console.error('Error generating Visit Prep:', error);
        return null;
    }
};

module.exports = {
    generateChildInsights,
    generateWeeklyDigestAI,
    generateVisitPrepAI
};
