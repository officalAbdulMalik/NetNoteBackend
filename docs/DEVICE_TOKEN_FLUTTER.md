# Device Token (Push Notifications) — Flutter Integration

This guide explains how the Flutter app registers a device for push
notifications and how to test delivery.

Push notifications are delivered through **Firebase Cloud Messaging (FCM)**.
The backend stores one or more FCM tokens per user (`User.fcmTokens[]`) and
sends to all of a user's devices, pruning dead tokens automatically.

Base URL examples:

```text
Local:   http://localhost:3000
Vercel:  https://your-backend-domain.vercel.app
```

Auth header (all device-token APIs require auth):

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

---

## 1. Overview of the flow

The backend does **not** capture tokens automatically. The app must register
the FCM token after login and whenever it changes.

Recommended lifecycle:

1. User logs in / signs up → app obtains a JWT.
2. App requests notification permission (iOS/Android 13+).
3. App reads the FCM token from `firebase_messaging`.
4. App calls `POST /api/notifications/device-token` to store it.
5. App listens to `onTokenRefresh` and re-registers on change.
6. On logout, app calls `DELETE /api/notifications/device-token` to remove it.

---

## 2. Register a device token

Call this after login and on every token refresh. It is idempotent — sending
the same token twice will not create duplicates.

### Endpoint

```http
POST /api/notifications/device-token
```

### Body

```json
{
  "token": "fcm-device-token-string"
}
```

### Success response

```json
{
  "success": true,
  "message": "Device token registered"
}
```

### Errors

| HTTP | code | Meaning |
|------|------|---------|
| 401 | `UNAUTHORIZED` / `TOKEN_EXPIRED` / `INVALID_TOKEN` | auth issue |
| 422 | `VALIDATION_ERROR` | `token` missing or empty |

---

## 3. Remove a device token

Call this on logout (or when the user disables notifications) so the backend
stops sending to that device.

### Endpoint

```http
DELETE /api/notifications/device-token
```

### Body

```json
{
  "token": "fcm-device-token-string"
}
```

### Success response

```json
{
  "success": true,
  "message": "Device token removed"
}
```

> Note: `DELETE` carries a JSON body here. The Dart `http` package supports a
> body on `delete` via `http.Request`, shown in the examples below.

---

## 4. Test push delivery

Use this to confirm push is wired up end-to-end without triggering a real event
(like an invite).

### Endpoint

```http
GET /api/notifications/check
```

Two modes:

- `GET /api/notifications/check` — sends a test push to the logged-in user's
  registered devices.
- `GET /api/notifications/check?token=<fcmToken>` — sends directly to one device
  token (useful before any token is stored).

### Success response

```json
{
  "success": true,
  "data": {
    "target": "registered devices",
    "sent": 1,
    "failed": 0
  }
}
```

If nothing was delivered, the response includes a `hint`:

```json
{
  "success": true,
  "data": {
    "target": "registered devices",
    "sent": 0,
    "failed": 0,
    "hint": "No push delivered. Register a device token via POST /api/notifications/device-token, or pass ?token=<fcmToken>."
  }
}
```

Invalid/expired tokens are pruned automatically and reported as
`prunedInvalidTokens`.

---

## 5. Push payload shape

Pushes are sent as FCM messages with both a visible `notification` block and a
`data` block. All `data` values are strings.

Example data for a caregiver invite:

```json
{
  "type": "caregiver_invite",
  "childId": "child-id",
  "role": "contributor"
}
```

The test endpoint sends `{ "type": "test" }`.

Use `data.type` in Flutter to decide how to route the tap (e.g. open the child
workspace for `caregiver_invite`).

---

## 6. Minimal Flutter setup

### 6.1 Dependencies

```yaml
dependencies:
  firebase_core: ^3.0.0
  firebase_messaging: ^15.0.0
  http: ^1.2.0
```

### 6.2 Get permission + token, then register

```dart
import 'dart:convert';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:http/http.dart' as http;

Future<void> registerDeviceToken({
  required String baseUrl,
  required String jwt,
}) async {
  final messaging = FirebaseMessaging.instance;

  // iOS / Android 13+ permission prompt
  await messaging.requestPermission();

  final token = await messaging.getToken();
  if (token == null) return;

  await _postDeviceToken(baseUrl: baseUrl, jwt: jwt, token: token);

  // Re-register whenever FCM rotates the token
  messaging.onTokenRefresh.listen((newToken) {
    _postDeviceToken(baseUrl: baseUrl, jwt: jwt, token: newToken);
  });
}

Future<void> _postDeviceToken({
  required String baseUrl,
  required String jwt,
  required String token,
}) async {
  final response = await http.post(
    Uri.parse('$baseUrl/api/notifications/device-token'),
    headers: {
      'Authorization': 'Bearer $jwt',
      'Content-Type': 'application/json',
    },
    body: jsonEncode({'token': token}),
  );

  final body = jsonDecode(response.body) as Map<String, dynamic>;
  if (response.statusCode != 200 || body['success'] != true) {
    throw Exception(body['error'] ?? 'Failed to register device token');
  }
}
```

### 6.3 Remove token on logout

```dart
Future<void> unregisterDeviceToken({
  required String baseUrl,
  required String jwt,
}) async {
  final token = await FirebaseMessaging.instance.getToken();
  if (token == null) return;

  // http.delete does not take a body; use a Request to send one.
  final request = http.Request(
    'DELETE',
    Uri.parse('$baseUrl/api/notifications/device-token'),
  )
    ..headers.addAll({
      'Authorization': 'Bearer $jwt',
      'Content-Type': 'application/json',
    })
    ..body = jsonEncode({'token': token});

  final streamed = await request.send();
  final response = await http.Response.fromStream(streamed);

  final body = jsonDecode(response.body) as Map<String, dynamic>;
  if (response.statusCode != 200 || body['success'] != true) {
    throw Exception(body['error'] ?? 'Failed to remove device token');
  }

  // Optional: stop this device from receiving anything further
  await FirebaseMessaging.instance.deleteToken();
}
```

### 6.4 Handle taps

```dart
import 'package:firebase_messaging/firebase_messaging.dart';

void wirePushHandlers() {
  // App opened from a notification tap (background -> foreground)
  FirebaseMessaging.onMessageOpenedApp.listen((message) {
    final type = message.data['type'];
    if (type == 'caregiver_invite') {
      final childId = message.data['childId'];
      // navigate to that child's workspace
    }
  });

  // Foreground messages (show your own in-app banner if desired)
  FirebaseMessaging.onMessage.listen((message) {
    // message.notification?.title / body
  });
}
```

---

## 7. Recommended app sequence

### On login / signup success
1. Save JWT
2. `registerDeviceToken(...)`
3. `wirePushHandlers()`

### On logout
1. `unregisterDeviceToken(...)`
2. Clear JWT

### To verify during development
1. Log in and register the token
2. Call `GET /api/notifications/check`
3. Confirm `data.sent >= 1` and the notification arrives on the device

---

## 8. Backend configuration (for reference)

Push requires Firebase Admin credentials on the backend. Provide **one** of:

```text
FIREBASE_SERVICE_ACCOUNT          # full service-account JSON (single line)
FIREBASE_SERVICE_ACCOUNT_BASE64   # base64 of that JSON (recommended for Vercel)
GOOGLE_APPLICATION_CREDENTIALS    # path to the service-account JSON file
```

If none are set, push is silently disabled (the APIs still respond `success: true`
with `sent: 0`) so the rest of the app keeps working. `GET /api/notifications/check`
now includes a `firebaseConfigured: false` flag and an explicit hint in this case,
so you can tell "not configured on the server" apart from "no device token
registered" without checking server logs.

On the VPS deployment, the service-account JSON file is intentionally excluded
from git and from the deploy sync (`.github/workflows/deploy.yml`), so it never
reaches the server automatically. Set `FIREBASE_SERVICE_ACCOUNT_BASE64` directly
in the VPS's `/root/opt/netnote/NetNoteBackend/.env` (base64 of the service
account JSON, one line) and reload PM2 — that file persists across deploys
since `deploy.yml` excludes `.env` from the sync.
