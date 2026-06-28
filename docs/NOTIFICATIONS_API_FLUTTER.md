# Notifications API + Flutter Integration

This guide maps the backend notifications APIs to the mobile screen shown in the design:

- filter chips like `All`, `Vaccines`, `AI flags`, `Caregivers`
- grouped sections like `TODAY` and `YESTERDAY`
- unread dots
- action buttons like `View schedule`, `Prep questions`, `View timeline`

## Current backend analysis

Before this update, the backend already had:

- `GET /api/notifications` to fetch raw notification rows
- `PATCH /api/notifications/:id/read`
- `PATCH /api/notifications/mark-all-read`
- `GET /api/notifications/settings`
- `PUT /api/notifications/settings`

That was enough for a basic list, but not enough for this screen because Flutter still had to:

- group items by day
- build filter-tab counts
- calculate unread totals
- map category styling/icons
- handle pagination cleanly

To support the screen directly, a new feed endpoint was added.

## Auth

All notification APIs require:

```http
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

Base URL examples:

```text
Local:  http://localhost:3000
Prod:   https://your-domain.vercel.app
```

## 1. Mobile-ready notifications feed

### Endpoint

```http
GET /api/notifications/feed
```

### Query params

| Param | Type | Notes |
|------|------|------|
| `category` | string | `all`, `vaccines`, `ai_flags`, `caregivers`, `milestones`, `appointments`, or raw backend values |
| `childId` | string | optional child-specific filtering |
| `unreadOnly` | boolean | `true` or `false` |
| `limit` | number | max `100`, default `20` |
| `cursor` | ISO date string | use `pagination.nextCursor` from the previous response |

### Example request

```http
GET /api/notifications/feed?category=all&limit=20
```

### Success response

```json
{
  "success": true,
  "data": {
    "summary": {
      "totalCount": 14,
      "unreadCount": 5
    },
    "filters": [
      { "key": "all", "label": "All", "totalCount": 14, "unreadCount": 5 },
      { "key": "vaccines", "label": "Vaccines", "totalCount": 4, "unreadCount": 2 },
      { "key": "ai_flags", "label": "AI flags", "totalCount": 3, "unreadCount": 1 },
      { "key": "caregivers", "label": "Caregivers", "totalCount": 2, "unreadCount": 1 },
      { "key": "milestones", "label": "Milestones", "totalCount": 3, "unreadCount": 1 },
      { "key": "appointments", "label": "Appointments", "totalCount": 2, "unreadCount": 0 }
    ],
    "items": [
      {
        "id": "notif-1",
        "category": "vaccine",
        "categoryKey": "vaccines",
        "categoryLabel": "Vaccines",
        "icon": "vaccine",
        "accentColor": "#F28AA5",
        "title": "6-month vaccines due",
        "subtitle": "Sofia is due for her DTaP and PCV15 boosters in 3 days.",
        "isRead": false,
        "createdAt": "2026-06-27T08:29:00.000Z",
        "timeLabel": "1:29 PM",
        "dayKey": "2026-06-27",
        "dayLabel": "TODAY",
        "child": {
          "id": "child-1",
          "name": "Sofia",
          "photoUrl": null
        },
        "actions": [
          {
            "label": "View schedule",
            "actionType": "view_schedule",
            "payload": {
              "childId": "child-1"
            }
          },
          {
            "label": "Prep questions",
            "actionType": "prep_questions",
            "payload": {
              "childId": "child-1"
            }
          }
        ]
      }
    ],
    "sections": [
      {
        "dateKey": "2026-06-27",
        "label": "TODAY",
        "items": []
      }
    ],
    "pagination": {
      "limit": 20,
      "hasMore": false,
      "nextCursor": null
    }
  }
}
```

## 2. Raw notifications list

If Flutter wants the legacy raw response instead of grouped feed data:

```http
GET /api/notifications
```

This now also accepts the same filters:

- `category`
- `childId`
- `unreadOnly`
- `limit`
- `cursor`

Use this only if you want direct database-shaped notification rows.

## 3. Unread badge count

### Endpoint

```http
GET /api/notifications/unread-count
```

### Example response

```json
{
  "success": true,
  "data": {
    "totalUnread": 5,
    "byCategory": {
      "vaccine": 2,
      "aiFlag": 1,
      "caregiverActivity": 1,
      "milestone": 1
    }
  }
}
```

Use this for:

- app-level badge counts
- notification tab badge
- lightweight refreshes without reloading the whole feed

## 4. Mark notification as read

```http
PATCH /api/notifications/:id/read
```

Response:

```json
{
  "success": true,
  "data": {
    "_id": "notif-1",
    "isRead": true
  }
}
```

## 5. Mark all notifications as read

```http
PATCH /api/notifications/mark-all-read
```

Response:

```json
{
  "success": true,
  "message": "All notifications marked as read"
}
```

## 6. Notification settings

### Get settings

```http
GET /api/notifications/settings
```

### Update settings

```http
PUT /api/notifications/settings
```

Example body:

```json
{
  "vaccineReminders": {
    "twoWeeksBefore": true,
    "threeDaysBefore": true,
    "dayOfAppt": true,
    "overdueAlert": false
  }
}
```

## Flutter integration

## Recommended screen flow

1. Load feed with `GET /api/notifications/feed?category=all&limit=20`
2. Render filter chips from `data.filters`
3. Render grouped list from `data.sections`
4. On chip tap, refetch feed with the selected `category`
5. On notification tap, call `PATCH /api/notifications/:id/read`
6. On infinite scroll, call the same feed endpoint with `cursor=nextCursor`
7. Optionally refresh top badge using `GET /api/notifications/unread-count`

## Example Flutter request

```dart
import 'dart:convert';
import 'package:http/http.dart' as http;

Future<Map<String, dynamic>> fetchNotificationFeed({
  required String baseUrl,
  required String token,
  String category = 'all',
  String? childId,
  bool unreadOnly = false,
  int limit = 20,
  String? cursor,
}) async {
  final query = <String, String>{
    'category': category,
    'unreadOnly': unreadOnly.toString(),
    'limit': limit.toString(),
  };

  if (childId != null && childId.isNotEmpty) {
    query['childId'] = childId;
  }

  if (cursor != null && cursor.isNotEmpty) {
    query['cursor'] = cursor;
  }

  final uri = Uri.parse('$baseUrl/api/notifications/feed')
      .replace(queryParameters: query);

  final response = await http.get(
    uri,
    headers: {
      'Authorization': 'Bearer $token',
      'Content-Type': 'application/json',
    },
  );

  final body = jsonDecode(response.body) as Map<String, dynamic>;

  if (response.statusCode != 200 || body['success'] != true) {
    throw Exception(body['error'] ?? 'Failed to load notifications');
  }

  return body['data'] as Map<String, dynamic>;
}
```

## Suggested Flutter models

```dart
class NotificationFeed {
  final NotificationSummary summary;
  final List<NotificationFilterChip> filters;
  final List<NotificationSection> sections;
  final NotificationPagination pagination;

  NotificationFeed({
    required this.summary,
    required this.filters,
    required this.sections,
    required this.pagination,
  });

  factory NotificationFeed.fromJson(Map<String, dynamic> json) {
    return NotificationFeed(
      summary: NotificationSummary.fromJson(
        json['summary'] as Map<String, dynamic>,
      ),
      filters: (json['filters'] as List<dynamic>)
          .map((e) => NotificationFilterChip.fromJson(e as Map<String, dynamic>))
          .toList(),
      sections: (json['sections'] as List<dynamic>)
          .map((e) => NotificationSection.fromJson(e as Map<String, dynamic>))
          .toList(),
      pagination: NotificationPagination.fromJson(
        json['pagination'] as Map<String, dynamic>,
      ),
    );
  }
}

class NotificationSummary {
  final int totalCount;
  final int unreadCount;

  NotificationSummary({
    required this.totalCount,
    required this.unreadCount,
  });

  factory NotificationSummary.fromJson(Map<String, dynamic> json) {
    return NotificationSummary(
      totalCount: json['totalCount'] as int,
      unreadCount: json['unreadCount'] as int,
    );
  }
}

class NotificationFilterChip {
  final String key;
  final String label;
  final int totalCount;
  final int unreadCount;

  NotificationFilterChip({
    required this.key,
    required this.label,
    required this.totalCount,
    required this.unreadCount,
  });

  factory NotificationFilterChip.fromJson(Map<String, dynamic> json) {
    return NotificationFilterChip(
      key: json['key'] as String,
      label: json['label'] as String,
      totalCount: json['totalCount'] as int,
      unreadCount: json['unreadCount'] as int,
    );
  }
}

class NotificationSection {
  final String dateKey;
  final String label;
  final List<NotificationItem> items;

  NotificationSection({
    required this.dateKey,
    required this.label,
    required this.items,
  });

  factory NotificationSection.fromJson(Map<String, dynamic> json) {
    return NotificationSection(
      dateKey: json['dateKey'] as String,
      label: json['label'] as String,
      items: (json['items'] as List<dynamic>)
          .map((e) => NotificationItem.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}

class NotificationItem {
  final String id;
  final String category;
  final String categoryKey;
  final String categoryLabel;
  final String icon;
  final String accentColor;
  final String title;
  final String subtitle;
  final bool isRead;
  final String createdAt;
  final String timeLabel;
  final List<NotificationActionItem> actions;

  NotificationItem({
    required this.id,
    required this.category,
    required this.categoryKey,
    required this.categoryLabel,
    required this.icon,
    required this.accentColor,
    required this.title,
    required this.subtitle,
    required this.isRead,
    required this.createdAt,
    required this.timeLabel,
    required this.actions,
  });

  factory NotificationItem.fromJson(Map<String, dynamic> json) {
    return NotificationItem(
      id: json['id'] as String,
      category: json['category'] as String,
      categoryKey: json['categoryKey'] as String,
      categoryLabel: json['categoryLabel'] as String,
      icon: json['icon'] as String,
      accentColor: json['accentColor'] as String,
      title: json['title'] as String,
      subtitle: json['subtitle'] as String? ?? '',
      isRead: json['isRead'] as bool,
      createdAt: json['createdAt'] as String,
      timeLabel: json['timeLabel'] as String,
      actions: (json['actions'] as List<dynamic>? ?? [])
          .map((e) => NotificationActionItem.fromJson(e as Map<String, dynamic>))
          .toList(),
    );
  }
}

class NotificationActionItem {
  final String label;
  final String actionType;
  final Map<String, dynamic> payload;

  NotificationActionItem({
    required this.label,
    required this.actionType,
    required this.payload,
  });

  factory NotificationActionItem.fromJson(Map<String, dynamic> json) {
    return NotificationActionItem(
      label: json['label'] as String,
      actionType: json['actionType'] as String,
      payload: Map<String, dynamic>.from(
        json['payload'] as Map? ?? const {},
      ),
    );
  }
}

class NotificationPagination {
  final int limit;
  final bool hasMore;
  final String? nextCursor;

  NotificationPagination({
    required this.limit,
    required this.hasMore,
    required this.nextCursor,
  });

  factory NotificationPagination.fromJson(Map<String, dynamic> json) {
    return NotificationPagination(
      limit: json['limit'] as int,
      hasMore: json['hasMore'] as bool,
      nextCursor: json['nextCursor'] as String?,
    );
  }
}
```

## UI mapping tips

- Use `filters` to render top chips instead of hardcoding them.
- Use `sections` directly for `TODAY`, `YESTERDAY`, and older date groups.
- Use `accentColor` for left border / unread dot styling.
- Use `icon` as a backend-provided semantic key, then map it to a Flutter icon locally.
- Use `actions[].actionType` to decide navigation behavior.

Suggested Flutter action handling:

```dart
void onNotificationAction(NotificationActionItem action) {
  switch (action.actionType) {
    case 'view_schedule':
      // navigate to vaccine schedule
      break;
    case 'prep_questions':
      // navigate to visit prep / AI questions
      break;
    case 'view_timeline':
      // navigate to child activity timeline
      break;
    case 'log_milestone':
      // navigate to milestone logging screen
      break;
  }
}
```

## Notes

- The new feed endpoint is presentation-friendly, but it still uses the existing `Notification` collection underneath.
- If you later want push notifications, the same feed payload can still power the in-app inbox.
- If you want, the next backend improvement can be automatic notification creation from logs, vaccines, milestones, and AI insight events.
