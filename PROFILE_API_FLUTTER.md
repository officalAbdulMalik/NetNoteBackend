# Profile Screen APIs

This document explains the backend APIs added for making the Profile screen dynamic in the Flutter app.

Base URL examples:

```text
Local:   http://localhost:3000
Vercel:  https://your-backend-domain.vercel.app
```

All profile APIs require the logged-in user token.

```http
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

## 1. Get Profile Summary

Use this API to load everything shown on the Profile screen:

- User name
- Email
- Avatar
- Premium/free membership label
- Children count
- Caregivers count
- Logs count
- Active baby
- Baby switcher list
- Active baby age and last logged time

### Endpoint

```http
GET /api/profile/summary
```

### Flutter Request

```dart
import 'dart:convert';
import 'package:http/http.dart' as http;

Future<Map<String, dynamic>> getProfileSummary({
  required String baseUrl,
  required String token,
}) async {
  final response = await http.get(
    Uri.parse('$baseUrl/api/profile/summary'),
    headers: {
      'Authorization': 'Bearer $token',
      'Content-Type': 'application/json',
    },
  );

  final body = jsonDecode(response.body) as Map<String, dynamic>;

  if (response.statusCode != 200 || body['success'] != true) {
    throw Exception(body['error'] ?? 'Failed to load profile summary');
  }

  return body['data'] as Map<String, dynamic>;
}
```

### Success Response

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "user-id",
      "fullName": "Sarah Jenkins",
      "email": "sarah.jenkins@email.com",
      "avatarUrl": null,
      "isPremium": true,
      "membershipLabel": "Premium Member"
    },
    "stats": {
      "children": 2,
      "caregivers": 3,
      "logs": 142
    },
    "activeBaby": {
      "id": "child-id-1",
      "name": "Sofia",
      "initial": "S",
      "photoUrl": null,
      "gender": "Girl",
      "dateOfBirth": "2025-10-27T00:00:00.000Z",
      "ageInMonths": 8,
      "ageLabel": "8 months",
      "lastLoggedAt": "2026-06-27T08:58:00.000Z",
      "lastLoggedLabel": "2h ago",
      "role": "admin"
    },
    "babies": [
      {
        "id": "child-id-1",
        "name": "Sofia",
        "initial": "S",
        "photoUrl": null,
        "gender": "Girl",
        "dateOfBirth": "2025-10-27T00:00:00.000Z",
        "ageInMonths": 8,
        "ageLabel": "8 months",
        "lastLoggedAt": "2026-06-27T08:58:00.000Z",
        "lastLoggedLabel": "2h ago",
        "role": "admin"
      },
      {
        "id": "child-id-2",
        "name": "Adam",
        "initial": "A",
        "photoUrl": null,
        "gender": "Boy",
        "dateOfBirth": "2026-01-27T00:00:00.000Z",
        "ageInMonths": 5,
        "ageLabel": "5 months",
        "lastLoggedAt": null,
        "lastLoggedLabel": "No logs yet",
        "role": "viewer"
      }
    ]
  }
}
```

### Flutter Model Classes

```dart
class ProfileSummary {
  final ProfileUser user;
  final ProfileStats stats;
  final BabyProfile? activeBaby;
  final List<BabyProfile> babies;

  ProfileSummary({
    required this.user,
    required this.stats,
    required this.activeBaby,
    required this.babies,
  });

  factory ProfileSummary.fromJson(Map<String, dynamic> json) {
    return ProfileSummary(
      user: ProfileUser.fromJson(json['user'] as Map<String, dynamic>),
      stats: ProfileStats.fromJson(json['stats'] as Map<String, dynamic>),
      activeBaby: json['activeBaby'] == null
          ? null
          : BabyProfile.fromJson(json['activeBaby'] as Map<String, dynamic>),
      babies: (json['babies'] as List<dynamic>)
          .map((item) => BabyProfile.fromJson(item as Map<String, dynamic>))
          .toList(),
    );
  }
}

class ProfileUser {
  final String id;
  final String fullName;
  final String email;
  final String? avatarUrl;
  final bool isPremium;
  final String membershipLabel;

  ProfileUser({
    required this.id,
    required this.fullName,
    required this.email,
    required this.avatarUrl,
    required this.isPremium,
    required this.membershipLabel,
  });

  factory ProfileUser.fromJson(Map<String, dynamic> json) {
    return ProfileUser(
      id: json['id'] as String,
      fullName: json['fullName'] as String,
      email: json['email'] as String,
      avatarUrl: json['avatarUrl'] as String?,
      isPremium: json['isPremium'] as bool,
      membershipLabel: json['membershipLabel'] as String,
    );
  }
}

class ProfileStats {
  final int children;
  final int caregivers;
  final int logs;

  ProfileStats({
    required this.children,
    required this.caregivers,
    required this.logs,
  });

  factory ProfileStats.fromJson(Map<String, dynamic> json) {
    return ProfileStats(
      children: json['children'] as int,
      caregivers: json['caregivers'] as int,
      logs: json['logs'] as int,
    );
  }
}

class BabyProfile {
  final String id;
  final String name;
  final String initial;
  final String? photoUrl;
  final String? gender;
  final String? dateOfBirth;
  final int? ageInMonths;
  final String? ageLabel;
  final String? lastLoggedAt;
  final String lastLoggedLabel;
  final String role;

  BabyProfile({
    required this.id,
    required this.name,
    required this.initial,
    required this.photoUrl,
    required this.gender,
    required this.dateOfBirth,
    required this.ageInMonths,
    required this.ageLabel,
    required this.lastLoggedAt,
    required this.lastLoggedLabel,
    required this.role,
  });

  factory BabyProfile.fromJson(Map<String, dynamic> json) {
    return BabyProfile(
      id: json['id'] as String,
      name: json['name'] as String,
      initial: json['initial'] as String,
      photoUrl: json['photoUrl'] as String?,
      gender: json['gender'] as String?,
      dateOfBirth: json['dateOfBirth'] as String?,
      ageInMonths: json['ageInMonths'] as int?,
      ageLabel: json['ageLabel'] as String?,
      lastLoggedAt: json['lastLoggedAt'] as String?,
      lastLoggedLabel: json['lastLoggedLabel'] as String,
      role: json['role'] as String,
    );
  }
}
```

### Flutter Usage Example

```dart
Future<void> loadProfile() async {
  final data = await getProfileSummary(
    baseUrl: 'https://your-backend-domain.vercel.app',
    token: authToken,
  );

  final summary = ProfileSummary.fromJson(data);

  print(summary.user.fullName);
  print(summary.user.membershipLabel);
  print(summary.stats.children);
  print(summary.stats.caregivers);
  print(summary.stats.logs);
  print(summary.activeBaby?.name);
}
```

### Screen Mapping

Use these fields for the Profile screen:

```text
Profile card name:        data.user.fullName
Profile card email:       data.user.email
Membership text:          data.user.membershipLabel
Children stat:            data.stats.children
Caregivers stat:          data.stats.caregivers
Logs stat:                data.stats.logs
Baby tabs/switcher:       data.babies
Selected baby card name:  data.activeBaby.name
Selected baby age:        data.activeBaby.ageLabel
Selected baby log text:   data.activeBaby.lastLoggedLabel
Avatar image:             data.user.avatarUrl
Baby image:               data.activeBaby.photoUrl
Baby fallback initial:    data.activeBaby.initial
```

If `activeBaby` is `null`, show an empty state or ask the user to add a baby.

## 2. Set Active Baby

Use this API when the user taps a baby in the baby switcher, for example switching from Sofia to Adam.

The backend saves the active baby on the user account and returns a fresh profile summary.

### Endpoint

```http
PATCH /api/profile/active-child
```

### Request Body

```json
{
  "childId": "child-id-2"
}
```

### Flutter Request

```dart
Future<ProfileSummary> setActiveBaby({
  required String baseUrl,
  required String token,
  required String childId,
}) async {
  final response = await http.patch(
    Uri.parse('$baseUrl/api/profile/active-child'),
    headers: {
      'Authorization': 'Bearer $token',
      'Content-Type': 'application/json',
    },
    body: jsonEncode({
      'childId': childId,
    }),
  );

  final body = jsonDecode(response.body) as Map<String, dynamic>;

  if (response.statusCode != 200 || body['success'] != true) {
    throw Exception(body['error'] ?? 'Failed to set active baby');
  }

  return ProfileSummary.fromJson(body['data'] as Map<String, dynamic>);
}
```

### Success Response

Same shape as `GET /api/profile/summary`.

```json
{
  "success": true,
  "data": {
    "user": {},
    "stats": {},
    "activeBaby": {},
    "babies": []
  }
}
```

## Error Responses

### Missing Token

```json
{
  "success": false,
  "error": "No token provided",
  "code": "UNAUTHORIZED"
}
```

### Invalid Token

```json
{
  "success": false,
  "error": "Invalid token",
  "code": "INVALID_TOKEN"
}
```

### Missing childId

```json
{
  "success": false,
  "error": "Validation failed",
  "code": "VALIDATION_ERROR"
}
```

### Child Not Found Or No Access

```json
{
  "success": false,
  "error": "Child not found or access denied",
  "code": "CHILD_NOT_FOUND"
}
```

## Recommended Flutter Flow

1. After login, save the JWT token from `/api/auth/signin`.
2. Open Profile screen.
3. Call `GET /api/profile/summary`.
4. Render profile user info, stats, active baby, and baby switcher.
5. When user selects another baby, call `PATCH /api/profile/active-child`.
6. Replace the Profile screen state with the returned summary.

## Testing

Backend tests were added for these APIs' service logic.

Run:

```bash
npm test
```

Expected result:

```text
tests 4
pass 4
fail 0
```

