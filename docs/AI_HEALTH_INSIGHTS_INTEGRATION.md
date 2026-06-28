# AI Health Insights Screen API

This document explains the backend API that powers the **AI health insights** screen
(the "AI summary" card and the "Overall health score" card) for the currently
selected baby.

The endpoint gathers the baby's **last 30 days** of tracked data (logs, sleep,
feeding, growth, milestones, upcoming appointments), summarises it into a compact
digest, and sends that digest to **Gemini** (the same model setup already used for
dashboard insights). It returns ready-to-render card data. If the AI key is missing
or the model fails, a deterministic fallback is returned so the screen never breaks.

Base URL examples:

```text
Local:   http://localhost:3000
Vercel:  https://your-backend-domain.vercel.app
```

All requests require the logged-in user token and access to the child.

```http
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

---

## Endpoint

```http
GET /api/ai-health-insights/:childId
```

- `:childId` — the currently selected baby's id.
- The caller must be an `admin`, `contributor`, or `viewer` of that child
  (enforced by the same access middleware used across the app).

There is no request body and no query parameters. The "last 30 days" window is
computed on the server.

---

## Flutter Request

```dart
import 'dart:convert';
import 'package:http/http.dart' as http;

Future<Map<String, dynamic>> getAiHealthInsights({
  required String baseUrl,
  required String token,
  required String childId,
}) async {
  final response = await http.get(
    Uri.parse('$baseUrl/api/ai-health-insights/$childId'),
    headers: {
      'Authorization': 'Bearer $token',
      'Content-Type': 'application/json',
    },
  );

  final body = jsonDecode(response.body) as Map<String, dynamic>;

  if (response.statusCode != 200 || body['success'] != true) {
    throw Exception(body['error'] ?? 'Failed to load AI health insights');
  }

  return body['data'] as Map<String, dynamic>;
}
```

> **Tip:** This call runs an AI model, so it can take a few seconds. Show a
> skeleton/loading state on the cards while it resolves, and cache the last good
> result per baby so switching back is instant.

---

## Success Response

```json
{
  "success": true,
  "data": {
    "period": {
      "childName": "Sofia",
      "rangeLabel": "last 30 days"
    },
    "aiSummary": {
      "label": "AI SUMMARY",
      "dateLabel": "Mar 14",
      "headline": "Sofia is developing well overall.",
      "body": "Sleep improved, milestones on track, feeding consistent. One area needs attention before the Mar 19 visit.",
      "cta": {
        "label": "Review visit prep",
        "action": "visit_prep",
        "appointmentId": "appt-uuid-123"
      }
    },
    "healthScore": {
      "overall": 8.2,
      "max": 10,
      "rating": "Good",
      "basis": "Based on logs, milestones, growth",
      "breakdown": [
        { "key": "sleep",      "label": "Sleep",       "score": 8.5 },
        { "key": "feeding",    "label": "Feeding",     "score": 8.8 },
        { "key": "growth",     "label": "Growth",      "score": 6.2 },
        { "key": "milestones", "label": "Milestones",  "score": 8.0 },
        { "key": "healthLogs", "label": "Health logs", "score": 7.8 }
      ],
      "scoreSummary": "The main thing to watch is growth — try logging weight every 2 weeks.",
      "disclaimer": "Not a medical diagnosis · Always consult your pediatrician"
    },
    "generatedFrom": "gemini-2.5-flash-lite"
  }
}
```

> `generatedFrom` is omitted when the deterministic fallback was used (no AI key /
> model failure). Treat its absence as "fallback content".

---

## Field Reference

### `period`

| Field        | Type   | Description                                          |
|--------------|--------|------------------------------------------------------|
| `childName`  | string | Baby's name, for the header (`Sofia · last 30 days`).|
| `rangeLabel` | string | Always `"last 30 days"`.                             |

### `aiSummary` (the purple card)

| Field             | Type           | Description                                                        |
|-------------------|----------------|-------------------------------------------------------------------|
| `label`           | string         | Eyebrow label, always `"AI SUMMARY"`.                             |
| `dateLabel`       | string         | Short date the summary was generated, e.g. `"Mar 14"`.           |
| `headline`        | string         | Bold headline (max ~6 words).                                     |
| `body`            | string         | 2–3 short sentences of plain-language summary.                    |
| `cta.label`       | string         | Button text, e.g. `"Review visit prep"` or `"View insights"`.    |
| `cta.action`      | string         | `"visit_prep"` or `"view_insights"` — use to route the tap.      |
| `cta.appointmentId` | string\|null | Appointment to open when `action === "visit_prep"`, else `null`.  |

**Handling the CTA in Flutter:**

```dart
final cta = data['aiSummary']['cta'];
switch (cta['action']) {
  case 'visit_prep':
    openVisitPrep(appointmentId: cta['appointmentId']);
    break;
  case 'view_insights':
  default:
    openHealthInsightsDetail();
}
```

### `healthScore` (the white card)

| Field          | Type   | Description                                                              |
|----------------|--------|--------------------------------------------------------------------------|
| `overall`      | number | Overall score `0–10`, one decimal (e.g. `8.2`).                          |
| `max`          | number | Always `10`. Render as `8.2 / 10`.                                       |
| `rating`       | string | Word rating: `Excellent`, `Good`, `Fair`, `Needs attention`, `Needs review`. |
| `basis`        | string | Subtitle, always `"Based on logs, milestones, growth"`.                  |
| `breakdown`    | array  | Exactly 5 bars, in display order (see below).                            |
| `scoreSummary` | string\|null | One-sentence "main thing to watch". May be `null`.                |
| `disclaimer`   | string | Always the medical disclaimer footer.                                    |

**`breakdown[]`** — render each as a labelled progress bar (`score / 10`):

| `key`        | `label`       |
|--------------|---------------|
| `sleep`      | Sleep         |
| `feeding`    | Feeding       |
| `growth`     | Growth        |
| `milestones` | Milestones    |
| `healthLogs` | Health logs   |

The order is stable, so you can iterate `breakdown` directly to build the bars.

```dart
final score = data['healthScore'];
for (final item in (score['breakdown'] as List)) {
  buildBar(
    label: item['label'],
    value: (item['score'] as num).toDouble() / 10.0, // 0.0–1.0
    scoreText: item['score'].toString(),
  );
}
```

---

## Error Responses

| Status | Body                                                                 | When                                 |
|--------|----------------------------------------------------------------------|--------------------------------------|
| 400    | `{ "success": false, "error": "childId is required" }`              | Missing `childId`.                   |
| 401    | `{ "success": false, "error": "No token provided", "code": "UNAUTHORIZED" }` | Missing/invalid token.       |
| 403    | `{ "success": false, "error": "Access denied", "code": "FORBIDDEN" }` | User has no access to this child.   |
| 404    | `{ "success": false, "error": "Child not found", "code": "CHILD_NOT_FOUND" }` | Unknown `childId`.         |

---

## How the Data Is Built (Backend Notes)

For maintainers — the flow lives in three files:

1. **`src/services/aiHealthScreen.service.js`** — `buildHealthDigest(childId)`
   queries the last 30 days of logs and computes a compact digest:
   - per-category log counts (`feeding`, `sleep`, `diaper`, `symptom`, …)
   - total + average sleep hours/day
   - feeding totals + average/day
   - latest growth + weight change vs the previous growth entry
   - milestone progress (completed / total / %)
   - the next upcoming appointment (drives the visit-prep CTA)
   - distinct logging days (logging consistency)
   - `heuristicScores` — gentle 0–10 estimates per area used to guide the AI and
     as the fallback baseline.

2. **`src/services/ai_insight.service.js`** — `generateHealthScreenCards(digest)`
   sends the digest to Gemini (`gemini-2.5-flash-lite` → `gemini-2.5-flash`
   fallback, same `runJsonPrompt` retry/parse helper as the rest of the app),
   then clamps/normalises the scores and shapes the response. If the AI key is
   absent or the model fails, `buildFallbackHealthScreen` returns the same shape
   from the heuristic scores.

3. **`src/controllers/aiHealthScreen.controller.js`** +
   **`src/routes/aiHealthScreen.routes.js`** — wire it to
   `GET /api/ai-health-insights/:childId` behind `protect` and `requireChildAccess`.

### Environment

The Gemini key is read from `AIAPI_KEY` (or `GEMINI_API_KEY` /
`GOOGLE_AI_API_KEY`) via `src/config/env.js`. No new environment variables are
required — it reuses the existing AI configuration.

> The endpoint generates fresh cards on every call (it is not persisted). If you
> want to cache results, cache on the client per baby, or add a short server-side
> cache keyed by `childId`.
