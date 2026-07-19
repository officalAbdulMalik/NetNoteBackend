# Flutter Integration — In-App Account Deletion (WebView)

This guide explains how the Flutter app opens the **Delete Account** web page in a
WebView, hands it the currently signed-in user's JWT so the page loads already
authenticated, lets the user pick a reason, deletes the account, and tells the
app when it's done so it can log the user out.

---

## 1. How it works (flow)

```
Flutter app (user already logged in, has JWT)
        │
        │  opens WebView at:  {WEB_URL}/delete-account#token=<JWT>
        ▼
Delete Account web page
        │  1. reads the token from the URL fragment (#token=...)
        │  2. GET  {API_BASE}/api/auth/me        → validates token, shows the user
        │  3. user selects a reason + types DELETE
        │  4. DELETE {API_BASE}/api/auth/me       → { reason, details }
        │                                          (Authorization: Bearer <JWT>)
        ▼
On success the page:
        │  • shows a "Your account has been deleted" screen
        │  • calls the native bridge:  AccountDeletion.postMessage("deleted")
        ▼
Flutter clears local session/tokens and routes to the login/onboarding screen.
```

- **Token transport:** the JWT is passed in the URL **fragment** (`#token=...`),
  not the query string. Fragments are never sent to the server or written to
  server logs. The page also strips the token from the address bar immediately
  after reading it (`history.replaceState`).
- **No re-login:** because the page validates the token via `/api/auth/me`, the
  user never re-enters their password. (The email/password form only appears if
  the page is opened directly in a browser without a token.)

---

## 2. Endpoints used

| Method | Path | Auth | Purpose |
| ------ | ---- | ---- | ------- |
| `GET`    | `/api/auth/me` | `Bearer <JWT>` | Validate token, load the signed-in user |
| `DELETE` | `/api/auth/me` | `Bearer <JWT>` | Permanently delete the account + all data |

**`DELETE /api/auth/me` request body (optional):**

```json
{
  "reason": "switched_app",
  "details": "Free-text, up to 1000 chars (optional)"
}
```

Allowed `reason` values:
`not_useful`, `too_complicated`, `missing_features`, `privacy_concerns`,
`switched_app`, `no_longer_needed`, `other`.

**Success response:** `200 OK`

```json
{ "success": true, "message": "Account deleted" }
```

The reason/details are stored server-side (in `AccountDeletionFeedback`) **before**
the account is removed, so the product team can see why users leave. No PII beyond
the soon-to-be-orphaned user id is kept.

---

## 3. The URL to open

```
{WEB_URL}/delete-account#token=<JWT>
```

- `{WEB_URL}` = wherever the marketing/web site is hosted (the Next.js `web/`
  app). Example: `https://littlelog.app/delete-account`.
- `<JWT>` = the same access token the app already uses for API calls
  (`Authorization: Bearer <JWT>`). **URL-encode it** before appending.

> Keep the base URL in your app config/env, e.g. `kDeleteAccountUrl`, rather than
> hardcoding it in multiple places.

---

## 4. Flutter implementation

### Option A — `webview_flutter` (recommended, in-app)

`pubspec.yaml`:

```yaml
dependencies:
  webview_flutter: ^4.7.0
```

```dart
import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';

class DeleteAccountWebView extends StatefulWidget {
  const DeleteAccountWebView({super.key, required this.jwt});

  /// The user's current access token (same one used for API calls).
  final String jwt;

  @override
  State<DeleteAccountWebView> createState() => _DeleteAccountWebViewState();
}

class _DeleteAccountWebViewState extends State<DeleteAccountWebView> {
  // Point this at your deployed web app.
  static const String _baseUrl = 'https://littlelog.app/delete-account';

  late final WebViewController _controller;

  @override
  void initState() {
    super.initState();

    final url = '$_baseUrl#token=${Uri.encodeComponent(widget.jwt)}';

    _controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      // The web page calls AccountDeletion.postMessage("deleted") when finished.
      ..addJavaScriptChannel(
        'AccountDeletion',
        onMessageReceived: (JavaScriptMessage message) {
          if (message.message == 'deleted') {
            _onAccountDeleted();
          }
        },
      )
      ..loadRequest(Uri.parse(url));
  }

  Future<void> _onAccountDeleted() async {
    // 1. Clear local session/tokens/secure storage.
    // 2. Optionally show a confirmation snackbar.
    // 3. Route the user to the login/onboarding screen.
    if (!mounted) return;
    Navigator.of(context).pushNamedAndRemoveUntil('/login', (route) => false);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Delete account')),
      body: WebViewWidget(controller: _controller),
    );
  }
}
```

Open it from your settings screen:

```dart
final jwt = await authRepository.getAccessToken(); // your existing token store
if (!mounted) return;
Navigator.of(context).push(
  MaterialPageRoute(builder: (_) => DeleteAccountWebView(jwt: jwt)),
);
```

### Option B — `flutter_inappwebview`

The page also supports `flutter_inappwebview`'s handler API. Register a handler
named `AccountDeletion`:

```dart
controller.addJavaScriptHandler(
  handlerName: 'AccountDeletion',
  callback: (args) {
    if (args.isNotEmpty && args.first == 'deleted') {
      _onAccountDeleted();
    }
  },
);
```

### Option C — external browser (`url_launcher`)

Simplest, but you can't detect completion automatically (no JS bridge). Use only
if an in-app WebView isn't an option.

```dart
final uri = Uri.parse('$_baseUrl#token=${Uri.encodeComponent(jwt)}');
await launchUrl(uri, mode: LaunchMode.externalApplication);
```

With this option, refresh the account state (e.g. call `/api/auth/me`) when the
app resumes; a `401` means the account is gone → log the user out.

---

## 5. Backend configuration (CORS)

The web page and the API are different origins, so the API must allow the web
app's origin. In the backend `.env`:

```env
# The origin the delete page is served from (the Next.js web app).
WEB_URL=https://littlelog.app
```

CORS currently allows `WEB_URL` and `capacitor://localhost`
(see `src/app.js`). If the web app is hosted on a different origin than
`WEB_URL`, add it to the CORS `origin` allowlist, otherwise the `GET`/`DELETE`
calls (and their preflight `OPTIONS`) will be blocked.

---

## 6. Security notes

- The token is passed in the URL **fragment** so it never reaches the server or
  logs; the page clears it from the address bar right after reading it.
- Deletion always requires a **valid token** and an explicit **type-"DELETE"**
  confirmation, preventing accidental or unauthorized deletion.
- Tokens are short-lived; if the token has expired, the page falls back to the
  email/password sign-in form.
- Prefer an **in-app WebView** over the system browser so the token isn't handed
  to another app and the session stays contained.

---

## 7. Quick test checklist

1. Set `_baseUrl` to your deployed web app (or a local `next dev` URL).
2. Ensure the backend allows the web origin via `WEB_URL`/CORS.
3. From the app, open the WebView with a **valid** JWT → you should land directly
   on the confirmation screen showing your name/email (no login prompt).
4. Pick a reason, type `DELETE`, tap delete → success screen appears and the app
   receives the `deleted` bridge message → user is logged out.
5. Verify the account is gone: a subsequent `GET /api/auth/me` returns `401`.
