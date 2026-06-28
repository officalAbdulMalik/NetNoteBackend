# Home / Dashboard Summary Integration

This guide explains the `homeSummary` object returned inside the Profile Summary
response, and how to consume it on the Flutter client. It focuses on the
**flattened `recentActivity`** shape (the `details` sub-object has been removed).

The `homeSummary` is everything needed to render the Home/Dashboard screen for
the currently active baby.

Base URL examples:

```text
Local:   http://localhost:3000
Vercel:  https://your-backend-domain.vercel.app
```

All requests require the logged-in user token:

```http
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

## Endpoint

`homeSummary` is returned as part of the profile summary:

```http
GET /api/profile/summary
```

It is also returned (refreshed for the new active baby) from:

```http
PATCH /api/profile/active-child
```

The `homeSummary` is built for `data.activeBaby`. If there is no active baby,
`data.homeSummary` is `null`.

## Response Shape

```json
{
  "success": true,
  "data": {
    "user": {},
    "stats": {},
    "activeBaby": {},
    "babies": [],
    "homeSummary": {
      "child": {},
      "recentActivity": [],
      "upcomingAppointment": null,
      "latestInsight": {},
      "smartInsight": {},
      "milestoneProgress": {},
      "nextMilestone": {},
      "latestGrowth": {}
    }
  }
}
```

### `homeSummary` fields

| Field                 | Type          | Description                                                        |
| --------------------- | ------------- | ----------------------------------------------------------------- |
| `child`               | object        | Full child document for the active baby.                          |
| `recentActivity`      | array (max 5) | Latest 5 logs, **flattened** (see below).                         |
| `upcomingAppointment` | object/null   | Next future appointment, or `null`.                               |
| `latestInsight`       | object/null   | Most recent AI health insight (score, flags, positive signals).   |
| `smartInsight`        | object        | A single AI-generated dashboard card (`title`, `message`, `tone`).|
| `milestoneProgress`   | object        | `{ total, completed, percentage }`.                               |
| `nextMilestone`       | object        | Suggested next milestone with tasks.                              |
| `latestGrowth`        | object        | `{ height, weight, loggedAt }`.                                   |

## Recent Activity (Flattened)

> **What changed:** each activity used to nest its data under a `details` key.
> That key is now removed and its fields are merged into the top-level object,
> giving a single flat map per activity. `recentActivity` is always the latest
> **5** logs, newest first.

### Before

```json
{
  "_id": "cceff5e9-...",
  "category": "bottle",
  "loggedAt": "2026-06-27T12:02:16.109Z",
  "details": {
    "startTime": "2026-06-27T12:02:04.151Z",
    "endTime": "2026-06-27T13:03:00.000Z",
    "amount": 121.5,
    "unit": "ml",
    "type": "Breast Milk",
    "symptoms": []
  }
}
```

### After

```json
{
  "_id": "cceff5e9-...",
  "childId": "b257aba4-...",
  "createdBy": "d978bf81-...",
  "category": "bottle",
  "notes": "",
  "loggedAt": "2026-06-27T12:02:16.109Z",
  "createdAt": "2026-06-27T12:02:16.423Z",
  "updatedAt": "2026-06-27T12:02:16.425Z",
  "__v": 0,
  "startTime": "2026-06-27T12:02:04.151Z",
  "endTime": "2026-06-27T13:03:00.000Z",
  "amount": 121.5,
  "unit": "ml",
  "type": "Breast Milk",
  "symptoms": []
}
```

### Common fields (always present)

| Field       | Type    | Description                              |
| ----------- | ------- | ---------------------------------------- |
| `_id`       | string  | Log id.                                  |
| `childId`   | string  | Child the log belongs to.                |
| `createdBy` | string  | User id that created the log.            |
| `category`  | string  | Activity type — drives which extra fields appear. |
| `notes`     | string  | Free-text notes (may be empty).          |
| `loggedAt`  | ISO date| When the activity happened.              |
| `createdAt` | ISO date| Record creation time.                    |
| `updatedAt` | ISO date| Record update time.                      |

### Category-specific fields

Because the data is flattened, the **extra keys differ per `category`**. Use
`category` to decide which fields to read.

| `category`                         | Likely extra fields                                              |
| ---------------------------------- | --------------------------------------------------------------- |
| `feeding`                          | `startTime`, `endTime`, `amount`, `unit`, `type`, `side`        |
| `bottle`                           | `startTime`, `endTime`, `amount`, `unit`, `type`               |
| `pump`                             | `startTime`, `endTime`, `leftAmount`, `rightAmount`, `totalAmount`, `unit` |
| `sleep`                            | `startTime`, `endTime`, `quality`, `location`                  |
| `diaper`                           | `diaperType`, `consistency`                                     |
| `meds`                             | `medName`, `dosage`                                             |
| `symptom`                          | `severity`, `symptoms`                                          |
| `milestone`                        | `milestone`                                                     |
| `growth`                           | `weight`, `height`, `unit`                                      |
| `hygiene` / `teath`                | `status`, `teethStatus`                                         |

> `symptoms` is an array of strings and may appear on multiple categories.
> Any field can be missing — always null-check.

## Flutter Models

```dart
class HomeSummary {
  final Map<String, dynamic> child;
  final List<RecentActivity> recentActivity;
  final Map<String, dynamic>? upcomingAppointment;
  final Map<String, dynamic>? latestInsight;
  final Map<String, dynamic>? smartInsight;
  final Map<String, dynamic>? milestoneProgress;
  final Map<String, dynamic>? nextMilestone;
  final Map<String, dynamic>? latestGrowth;

  HomeSummary({
    required this.child,
    required this.recentActivity,
    this.upcomingAppointment,
    this.latestInsight,
    this.smartInsight,
    this.milestoneProgress,
    this.nextMilestone,
    this.latestGrowth,
  });

  factory HomeSummary.fromJson(Map<String, dynamic> json) {
    return HomeSummary(
      child: (json['child'] as Map<String, dynamic>?) ?? {},
      recentActivity: ((json['recentActivity'] as List<dynamic>?) ?? [])
          .map((e) => RecentActivity.fromJson(e as Map<String, dynamic>))
          .toList(),
      upcomingAppointment: json['upcomingAppointment'] as Map<String, dynamic>?,
      latestInsight: json['latestInsight'] as Map<String, dynamic>?,
      smartInsight: json['smartInsight'] as Map<String, dynamic>?,
      milestoneProgress: json['milestoneProgress'] as Map<String, dynamic>?,
      nextMilestone: json['nextMilestone'] as Map<String, dynamic>?,
      latestGrowth: json['latestGrowth'] as Map<String, dynamic>?,
    );
  }
}

/// A flattened activity log. Common fields are typed; category-specific
/// fields are read from [raw] so new fields never break parsing.
class RecentActivity {
  final String id;
  final String category;
  final String notes;
  final DateTime? loggedAt;
  final Map<String, dynamic> raw;

  RecentActivity({
    required this.id,
    required this.category,
    required this.notes,
    required this.loggedAt,
    required this.raw,
  });

  factory RecentActivity.fromJson(Map<String, dynamic> json) {
    return RecentActivity(
      id: (json['_id'] ?? '') as String,
      category: (json['category'] ?? '') as String,
      notes: (json['notes'] ?? '') as String,
      loggedAt: json['loggedAt'] != null
          ? DateTime.tryParse(json['loggedAt'] as String)
          : null,
      raw: json,
    );
  }

  // Convenience getters for category-specific fields.
  num? get amount => raw['amount'] as num?;
  String? get unit => raw['unit'] as String?;
  String? get type => raw['type'] as String?;
  String? get side => raw['side'] as String?;
  DateTime? get startTime => raw['startTime'] != null
      ? DateTime.tryParse(raw['startTime'] as String)
      : null;
  DateTime? get endTime =>
      raw['endTime'] != null ? DateTime.tryParse(raw['endTime'] as String) : null;
  String? get milestone => raw['milestone'] as String?;
  List<String> get symptoms =>
      ((raw['symptoms'] as List<dynamic>?) ?? []).cast<String>();
}
```

## Rendering Recent Activity

```dart
Widget buildActivityTile(RecentActivity a) {
  switch (a.category) {
    case 'feeding':
    case 'bottle':
      return ListTile(
        title: Text('${a.type ?? 'Feeding'} • ${a.amount ?? ''}${a.unit ?? ''}'),
        subtitle: Text(a.loggedAt?.toLocal().toString() ?? ''),
      );
    case 'milestone':
      return ListTile(
        title: Text(a.milestone ?? 'Milestone'),
        subtitle: Text(a.loggedAt?.toLocal().toString() ?? ''),
      );
    default:
      return ListTile(
        title: Text(a.category),
        subtitle: Text(a.loggedAt?.toLocal().toString() ?? ''),
      );
  }
}
```

## Notes

- `recentActivity` is capped at **5** items, sorted newest first by `loggedAt`.
- Field sets vary by `category` — always branch on `category` and null-check.
- `homeSummary` is `null` when the user has no active baby.
- `latestInsight` / `nextMilestone` are AI-generated and may take longer on the
  first load of the day; keep your loading state forgiving.
