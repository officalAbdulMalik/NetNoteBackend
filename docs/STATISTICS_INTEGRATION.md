# Statistics API — Integration Guide

Endpoint for charting a child's activity (feeding, sleep, diaper, growth, etc.)
over a time window, plus a quick summary of key metrics.

## Endpoint

```
GET /api/statistics/:childId
```

**Auth:** Bearer token required (`Authorization: Bearer <token>`).
**Access:** caller must have `admin`, `contributor`, or `viewer` access to the child.

### Query parameters

| Param        | Required | Default       | Description |
|--------------|----------|---------------|-------------|
| `category`   | no       | `all`         | A single category (e.g. `Feeding`) or `all` for every category. Case-insensitive. Omitting it is the same as `all`. |
| `timeFilter` | no       | `This Week`   | One of: `Today`, `This Week`, `Last Week`, `This Month`, `Last Month`. |
| `tzOffset`   | no       | server time   | The client's timezone offset in **minutes east of UTC**. Send `-DateTime.now().timeZoneOffset.inMinutes` (Dart) / `-new Date().getTimezoneOffset()` (JS). **Strongly recommended** — without it, day boundaries are computed in the server's timezone (UTC on production), so "Today" and weekday grouping can be off. |

> **Important:** always pass `tzOffset`. The server runs in UTC; for a user in
> UTC+5, "Today" without `tzOffset` would start at 05:00 their local time and
> logs after midnight would land on the wrong day.

### Example requests

```
GET /api/statistics/b257aba4-...?timeFilter=This%20Week&tzOffset=300
GET /api/statistics/b257aba4-...?category=all&timeFilter=This%20Week&tzOffset=300
GET /api/statistics/b257aba4-...?category=Feeding&timeFilter=Today&tzOffset=300
```

## Response shape

`data.statistics` is **always an array of `{ category, days }` objects**, whether
you request one category or all of them. The client iterates the array and reads
each entry's `category` — it never needs to know category names ahead of time, so
admin-added categories appear automatically.

```json
{
  "success": true,
  "data": {
    "statistics": [
      {
        "category": "feeding",
        "days": [
          { "label": "Mon", "count": 3, "totalAmount": 12, "totalDuration": 0,
            "wet": 0, "dirty": 0, "both": 0, "weight": 0, "height": 0 },
          { "label": "Tue", "count": 0, "totalAmount": 0, "totalDuration": 0,
            "wet": 0, "dirty": 0, "both": 0, "weight": 0, "height": 0 }
        ]
      },
      { "category": "diaper", "days": [ /* same day-bucket shape */ ] },
      { "category": "sleep",  "days": [ /* ... */ ] }
    ],
    "summary": {
      "avgSleep": "7.5h",
      "feedingsToday": "4",
      "currentWeight": "8.2kg",
      "weightDiff": "+0.3kg this week",
      "diapersToday": "5"
    }
  }
}
```

- `category` is the lowercase category name; `days` is its ordered day series.
- A **single-category** request returns a one-element array (just that category).
- An **all-categories** request returns one entry **per category that has logs**
  in the range, sorted alphabetically by category. Categories with no logs in the
  range are omitted (there's no fixed category list — they're derived from the data).
- Within a returned category, every day in the range is still present (zero-filled),
  so each chart has a complete series.

### Day bucket fields

Each entry's `days` is an **ordered array of day buckets**:

- Week filters (`This Week`, `Last Week`): 7 buckets, `label` = `Mon`…`Sun`.
- Month filters (`This Month`, `Last Month`): one bucket per day, `label` = `M/D`.
- `Today`: a single bucket for today.

| Field           | Applies to        | Meaning |
|-----------------|-------------------|---------|
| `label`         | all               | Day label for the X axis. |
| `count`         | all               | Number of logs that day. |
| `totalAmount`   | feeding, bottle, pump | Summed amount fed/pumped. ⚠️ raw sum — see units note. |
| `totalDuration` | sleep             | Total sleep hours that day. |
| `wet` / `dirty` / `both` | diaper   | Diaper change counts by type. |
| `weight` / `height` | growth        | Latest weight/height recorded that day. |

Categories without special metrics (`meds`, `symptom`, `milestone`, `hygiene`,
`vaccine`, `walking`, `playtime`, `teath`) only populate `count`.

### Summary fields

`summary` is independent of `category`/`timeFilter`:

| Field           | Meaning |
|-----------------|---------|
| `avgSleep`      | Avg sleep hours/day over the last 7 days (e.g. `"7.5h"`). |
| `feedingsToday` | Feeding log count for today. |
| `currentWeight` | Latest recorded weight (e.g. `"8.2kg"`). |
| `weightDiff`    | Change vs the previous growth log (`"+0.3kg this week"`, or `"No previous data"` when only one weight exists). |
| `diapersToday`  | Diaper log count for today. |

## Categories

Categories are **not a fixed list on this endpoint** — the `all` response is built
from whatever categories exist in the child's logs, so new categories appear
automatically. Categories with metric-specific fields today: `feeding`, `bottle`,
`pump` (`totalAmount`), `sleep` (`totalDuration`), `diaper` (`wet`/`dirty`/`both`),
`growth` (`weight`/`height`). Any other category still returns `count` per day.

`category` is case-insensitive (`Feeding` == `feeding`). Returned `category` values
are always lowercase.

## Errors

| Status | Body | When |
|--------|------|------|
| `400`  | `{ "success": false, "error": "childId is required" }` | Missing `childId`. |
| `401`  | auth error | Missing/invalid token. |
| `403`  | access error | No access to the child. |

## Notes & caveats

- **Units are not normalized.** `totalAmount` sums raw `amount` values; if some
  feeds are in `oz` and others in `ml`, the sum mixes them. Normalize/convert on
  the client if you display a single unit, or keep feeds in one unit.
- **Empty days are included** (zeroed) for complete charts.
- **Timezone** determines everything about day grouping — always send `tzOffset`.

## Flutter example

```dart
final tzOffset = -DateTime.now().timeZoneOffset.inMinutes; // minutes east of UTC

final uri = Uri.parse('$baseUrl/api/statistics/$childId').replace(
  queryParameters: {
    'category': 'all',          // or 'Feeding' for one
    'timeFilter': 'This Week',
    'tzOffset': '$tzOffset',
  },
);

final res = await http.get(uri, headers: {'Authorization': 'Bearer $token'});
final body = jsonDecode(res.body);

final List statistics = body['data']['statistics'];
final Map<String, dynamic> summary = body['data']['summary'];

// Same access pattern for single or multiple categories — just iterate:
for (final entry in statistics) {
  final String category = entry['category'];
  final List days = entry['days'];
  print('== $category ==');
  for (final day in days) {
    print('${day['label']}: count=${day['count']} amount=${day['totalAmount']}');
  }
}
```
