# Invites Flow + Flutter Integration

This guide explains how the Flutter app should integrate with the caregiver invite flow.

It covers both branches:

- existing user: invited email already exists in the backend
- new user: invited email does not exist yet

Base URL examples:

```text
Local:   http://localhost:3000
Vercel:  https://your-backend-domain.vercel.app
```

Auth header for protected APIs:

```http
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

Standard response envelope:

```json
{ "success": true, "data": ... }
```

```json
{ "success": false, "error": "Human message", "code": "MACHINE_CODE" }
```

## Roles

Allowed invite roles:

- `admin`
- `contributor`
- `viewer`

Suggested UI copy:

- `admin`: can manage caregivers and baby data
- `contributor`: can add logs/notes
- `viewer`: read only

## 1. Send invite from Flutter

Use this from the caregivers screen when an admin taps the add button.

### Endpoint

```http
POST /api/invites/:childId
```

### Body

```json
{
  "email": "sarah.helper@care.com",
  "role": "contributor"
}
```

### Success response

```json
{
  "success": true,
  "data": {
    "inviteId": "invite-id",
    "status": "pending",
    "expiresAt": "2026-06-30T12:00:00.000Z",
    "recipientExists": true,
    "delivery": "in_app_notification"
  }
}
```

Possible `delivery` values:

- `in_app_notification`: invited email already belongs to a user
- `email_link`: invited email is not registered yet

### Flutter handling

If `recipientExists == true`:

- show success like: `Invite sent. The caregiver will see it in their notifications.`
- keep the invite in the `Pending Invites` list until accepted/rejected/cancelled

If `recipientExists == false`:

- show success like: `Invite sent. They will receive the app link and onboarding instructions.`
- keep the invite in the `Pending Invites` list

### Common errors

| HTTP | code | Meaning |
|------|------|---------|
| 409 | `ALREADY_MEMBER` | user is already assigned to this baby |
| 409 | `INVITE_PENDING` | pending invite already exists for this email |
| 422 | `VALIDATION_ERROR` | email/role body is invalid |

## 2. Show pending invites on caregivers screen

### Endpoint

```http
GET /api/invites/:childId
```

Defaults to pending invites only.

### Example response

```json
{
  "success": true,
  "data": [
    {
      "_id": "invite-id",
      "childId": "child-id",
      "email": "uncle.joe@email.com",
      "role": "viewer",
      "status": "pending",
      "expiresAt": "2026-06-30T12:00:00.000Z",
      "createdAt": "2026-06-27T12:00:00.000Z",
      "invitedBy": {
        "_id": "user-id",
        "fullName": "Dad",
        "email": "dad@email.com",
        "avatarUrl": null
      }
    }
  ]
}
```

Use this to render:

- pending invite email
- invited role
- cancel button

## 3. Existing user flow

This is the branch where the invited email already exists in the database.

### What happens on backend

When the admin sends the invite:

- a pending invite is created
- an in-app notification is created for the invited user
- no signup flow is required

### Flutter app behavior for invited user

Recommended order:

1. Load notifications feed
2. Load received invites inbox
3. Let the user preview or accept/reject the invite

### 3.1 Get received invites inbox

### Endpoint

```http
GET /api/invites/me/received
```

### Example response

```json
{
  "success": true,
  "data": [
    {
      "_id": "invite-id",
      "childId": {
        "_id": "child-id",
        "name": "Sofia",
        "photoUrl": null
      },
      "invitedBy": {
        "_id": "user-id",
        "fullName": "Dad",
        "email": "dad@email.com",
        "avatarUrl": null
      },
      "email": "invitee@email.com",
      "role": "contributor",
      "token": "invite-token",
      "status": "pending",
      "expiresAt": "2026-06-30T12:00:00.000Z",
      "createdAt": "2026-06-27T12:00:00.000Z"
    }
  ]
}
```

Important:

- this endpoint includes the `token`
- Flutter should store that token only long enough to accept or reject the invite

### 3.2 Accept invite

### Endpoint

```http
POST /api/invites/accept
```

### Body

```json
{
  "token": "invite-token"
}
```

### Success response

```json
{
  "success": true,
  "data": {
    "childId": "child-id",
    "role": "contributor"
  }
}
```

After success:

- refresh profile summary or children list
- refresh caregivers list for that child
- navigate the user into that baby's workspace

### 3.3 Reject invite

### Endpoint

```http
POST /api/invites/reject
```

### Body

```json
{
  "token": "invite-token"
}
```

### Success response

```json
{
  "success": true,
  "data": {
    "childId": "child-id",
    "status": "rejected"
  }
}
```

## 4. New user flow

This is the branch where the invited email is not yet registered.

### What happens on backend

When the admin sends the invite:

- a pending invite is created
- the backend sends the app link / invite link
- the invite remains pending until the new user signs up and accepts

### Recommended Flutter flow

1. User opens invite link from email
2. App extracts the invite token
3. App calls public preview API
4. App shows baby name, inviter, role, and invitation code during onboarding
5. User signs up or signs in using the same email
6. After auth completes, app accepts the invite using the token
7. User enters the baby's workspace with the assigned role

## 5. Public invite preview for onboarding

Use this before login/signup.

### Endpoint

```http
GET /api/invites/preview/:token
```

### Success response

```json
{
  "success": true,
  "data": {
    "inviteId": "invite-id",
    "childId": "child-id",
    "childName": "Sofia",
    "childPhoto": null,
    "inviterName": "Dad",
    "inviterAvatar": null,
    "invitationCode": "invite-id",
    "role": "viewer",
    "expiresAt": "2026-06-30T12:00:00.000Z",
    "onboarding": {
      "childName": "Sofia",
      "invitationCode": "invite-id",
      "assignedRole": "viewer"
    }
  }
}
```

### Flutter usage

Use `data.onboarding` to populate onboarding screens:

- baby name: `childName`
- invitation code: `invitationCode`
- assigned role: `assignedRole`

Suggested screen copy:

- `You've been invited to help care for Sofia`
- `Your access: Contributor`
- `Invitation code: invite-id`

## 6. Signup / signin integration

After onboarding or normal login, Flutter should use auth responses to decide whether the user already has access to any baby.

### Email signup

```http
POST /api/auth/signup
```

### Email signin

```http
POST /api/auth/signin
```

### Social signin

```http
POST /api/auth/social
```

### Relevant auth response fields

```json
{
  "success": true,
  "user": {
    "_id": "user-id",
    "email": "invitee@email.com"
  },
  "token": "jwt-token",
  "hasChildren": false,
  "onboarding": {
    "isComplete": false,
    "hasChildren": false,
    "step": "ADD_CHILD"
  }
}
```

Important frontend rules:

- for invite onboarding, save the invite token locally before signup/signin
- after signup/signin succeeds, call `/api/invites/accept` with that token
- after accept succeeds, refresh profile or children list

## 7. Onboarding completion logic

The backend now considers onboarding complete when the user has at least one active baby membership.

That means:

- parent who created a baby: onboarding complete
- caregiver who accepted an invite: onboarding complete

### Endpoint

```http
GET /api/auth/onboarding-status
```

### Response

```json
{
  "success": true,
  "data": {
    "isComplete": true,
    "hasChildren": true,
    "step": "COMPLETED"
  }
}
```

## 8. Deep-link handling in Flutter

Backend invite links are based on the invite token:

```text
nestnote://invite?token=<token>
```

Recommended Flutter deep-link steps:

1. capture the incoming link
2. parse `token`
3. call `GET /api/invites/preview/:token`
4. if user is not authenticated, route to onboarding/signup
5. if user is authenticated and email matches, allow immediate accept

If the token is invalid or expired, backend returns:

- `404 INVITE_NOT_FOUND`
- `410 INVITE_EXPIRED`

## 9. Recommended Flutter state flow

### Admin side

1. Load caregivers list
2. Load pending invites
3. Send invite
4. Read `recipientExists` and `delivery`
5. Show branch-specific success message
6. Refresh pending invites list

### Existing user invitee

1. Load notifications feed
2. Load `/api/invites/me/received`
3. Show accept/reject CTA
4. Accept invite
5. Refresh profile and child access

### New user invitee

1. Open invite deep link
2. Preview invite
3. Show onboarding with baby name and invitation code
4. Sign up / sign in with the invited email
5. Accept invite using saved token
6. Enter baby workspace

## 10. Minimal Dart request examples

```dart
import 'dart:convert';
import 'package:http/http.dart' as http;

Future<Map<String, dynamic>> getInvitePreview({
  required String baseUrl,
  required String token,
}) async {
  final response = await http.get(
    Uri.parse('$baseUrl/api/invites/preview/$token'),
    headers: {'Content-Type': 'application/json'},
  );

  final body = jsonDecode(response.body) as Map<String, dynamic>;

  if (response.statusCode != 200 || body['success'] != true) {
    throw Exception(body['error'] ?? 'Failed to preview invite');
  }

  return body['data'] as Map<String, dynamic>;
}

Future<List<dynamic>> getReceivedInvites({
  required String baseUrl,
  required String jwt,
}) async {
  final response = await http.get(
    Uri.parse('$baseUrl/api/invites/me/received'),
    headers: {
      'Authorization': 'Bearer $jwt',
      'Content-Type': 'application/json',
    },
  );

  final body = jsonDecode(response.body) as Map<String, dynamic>;

  if (response.statusCode != 200 || body['success'] != true) {
    throw Exception(body['error'] ?? 'Failed to load invites');
  }

  return body['data'] as List<dynamic>;
}

Future<Map<String, dynamic>> acceptInvite({
  required String baseUrl,
  required String jwt,
  required String token,
}) async {
  final response = await http.post(
    Uri.parse('$baseUrl/api/invites/accept'),
    headers: {
      'Authorization': 'Bearer $jwt',
      'Content-Type': 'application/json',
    },
    body: jsonEncode({'token': token}),
  );

  final body = jsonDecode(response.body) as Map<String, dynamic>;

  if (response.statusCode != 200 || body['success'] != true) {
    throw Exception(body['error'] ?? 'Failed to accept invite');
  }

  return body['data'] as Map<String, dynamic>;
}
```

Note:

- `GET /api/invites/me/received` returns a list in `data`, so Flutter should parse it into `List<dynamic>` or a typed invite model list

## 11. Error codes

| HTTP | code | Meaning |
|------|------|---------|
| 401 | `UNAUTHORIZED` / `TOKEN_EXPIRED` / `INVALID_TOKEN` | auth issue |
| 403 | `WRONG_EMAIL` | signed-in email does not match invite email |
| 404 | `INVITE_NOT_FOUND` | token not found or no longer pending |
| 409 | `ALREADY_MEMBER` | user already belongs to this baby's care team |
| 409 | `INVITE_PENDING` | duplicate pending invite |
| 410 | `INVITE_EXPIRED` | invite expired |
| 422 | `VALIDATION_ERROR` | invalid request body |

## 12. Recommended UX copy

Existing user after admin sends invite:

- `Invite sent. They'll see it in the app.`

New user after admin sends invite:

- `Invite sent. They'll receive the app link and onboarding steps.`

New user onboarding:

- `You were invited to Sofia's care team`
- `Role: Contributor`
- `Invitation code: invite-id`

Accept success:

- `You're now part of Sofia's care team.`
