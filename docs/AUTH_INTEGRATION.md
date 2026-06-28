# Authentication Integration Guide

Complete client integration reference for the NestNote auth flow: email/password,
social (Google / Apple), session handling, profile, and password reset.

- **Base URL:** `https://<your-host>/api`
- **Auth routes prefix:** `/api/auth`
- **Content type:** `application/json` (except avatar upload — `multipart/form-data`)
- **Auth scheme:** `Authorization: Bearer <JWT>`

---

## Table of contents

1. [Conventions](#1-conventions)
2. [Token & session handling](#2-token--session-handling)
3. [Email / password](#3-email--password)
   - [Sign up](#31-sign-up)
   - [Sign in](#32-sign-in)
4. [Social auth (Google / Apple)](#4-social-auth-google--apple)
5. [The authenticated user](#5-the-authenticated-user)
6. [Profile management](#6-profile-management)
7. [Password reset](#7-password-reset)
8. [Account data: export & delete](#8-account-data-export--delete)
9. [Error codes reference](#9-error-codes-reference)
10. [Recommended client flow](#10-recommended-client-flow)

---

## 1. Conventions

### Success envelope

All successful responses are JSON with `success: true`. Auth responses that
establish a session also include `user`, `token`, `onboarding`, and `hasChildren`
at the top level:

```json
{
  "success": true,
  "user": { "...": "..." },
  "token": "<JWT>",
  "onboarding": { "isComplete": false, "hasChildren": false, "step": "ADD_CHILD" },
  "hasChildren": false
}
```

### Error envelope

```json
{
  "success": false,
  "error": "Human-readable message",
  "code": "MACHINE_CODE"
}
```

Validation failures (`422`) additionally include an `errors` array from
`express-validator`:

```json
{
  "success": false,
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "errors": [
    { "type": "field", "msg": "Please provide a valid email", "path": "email", "location": "body" }
  ]
}
```

> Always branch on `code`, not on the human-readable `error` string.

### Rate limiting

- **Global:** 100 requests / 15 min per IP.
- **Auth endpoints** (`/signup`, `/signin`, `/login`, `/forgot-password`, `/reset-password`, `/social`): 10 requests / 15 min per IP.

Exceeding either returns `429` with code `TOO_MANY_REQUESTS`.

---

## 2. Token & session handling

- On successful signup / signin / social / reset-password, you receive a **JWT** in `token`.
- Send it on every authenticated request:

  ```
  Authorization: Bearer <token>
  ```

- The token is configured with a `7d` lifetime, but store it securely
  (Keychain / Keystore / secure storage) and treat it as the session.
- The API is **stateless** — `POST /api/auth/signout` simply returns success;
  there is no server-side token revocation. To "log out", delete the token
  from client storage.

**Auth failures on protected routes:**

| HTTP | code             | Meaning                                   |
|------|------------------|-------------------------------------------|
| 401  | `UNAUTHORIZED`   | No `Bearer` token supplied                |
| 401  | `INVALID_TOKEN`  | Token malformed / signature invalid       |
| 401  | `TOKEN_EXPIRED`  | Token expired                             |
| 401  | `USER_NOT_FOUND` | Token valid but the user no longer exists |

On any of these, clear local state and route the user back to sign-in.

---

## 3. Email / password

### 3.1 Sign up

`POST /api/auth/signup`

**Body**

| Field      | Required | Notes                                              |
|------------|----------|----------------------------------------------------|
| `email`    | yes      | Valid email; stored lowercased/trimmed             |
| `password` | yes      | Minimum 8 characters                               |
| `fullName` | yes      | The user's name (legacy alias `name` also accepted)|

```json
{
  "email": "jane@example.com",
  "password": "hunter2hunter",
  "fullName": "Jane Doe"
}
```

**`201 Created`**

```json
{
  "success": true,
  "user": {
    "_id": "665f...",
    "email": "jane@example.com",
    "fullName": "Jane Doe",
    "authProvider": "email",
    "language": "English",
    "isPremium": false,
    "isActive": true,
    "createdAt": "2026-06-28T10:00:00.000Z",
    "updatedAt": "2026-06-28T10:00:00.000Z"
  },
  "token": "<JWT>",
  "onboarding": { "isComplete": false, "hasChildren": false, "step": "ADD_CHILD" },
  "hasChildren": false,
  "autoJoinedChildren": []
}
```

**Notes**

- `autoJoinedChildren` is populated when the email had a pending caregiver
  invite — those children are auto-assigned and onboarding may already be complete.
- **Errors:** `409 EMAIL_EXISTS`, `422 VALIDATION_ERROR`, `400 BAD_REQUEST` (missing fields).

### 3.2 Sign in

`POST /api/auth/signin` &nbsp;(alias: `POST /api/auth/login`)

**Body**

```json
{ "email": "jane@example.com", "password": "hunter2hunter" }
```

**`200 OK`** — same envelope as signup (`user`, `token`, `onboarding`, `hasChildren`).

**Errors:** `404 USER_NOT_FOUND`, `401 INVALID_PASSWORD`, `422 VALIDATION_ERROR`.

> A social-only account (created via Google/Apple, no password set) will return
> `401 INVALID_PASSWORD` on password sign-in. Steer such users to the social button.

---

## 4. Social auth (Google / Apple)

**OAuth happens entirely on the client.** The client runs the native Google /
Apple sign-in, obtains the provider **`idToken`**, and posts it here. The backend
**verifies the `idToken` server-side** (Google `OAuth2Client` / Apple
`apple-signin-auth`) — that verified token is the source of truth for `email`
and, when the provider returns them, `name` and `photo`.

A single endpoint handles **both registration and login**. Use `isNew` in the
response to tell them apart.

`POST /api/auth/social`

**Body**

| Field       | Required | Notes                                                                       |
|-------------|----------|-----------------------------------------------------------------------------|
| `provider`  | yes      | `"google"` or `"apple"`                                                      |
| `idToken`   | yes      | The provider ID token from the client OAuth flow                            |
| `phone`     | no       | Client-collected; OAuth providers don't return a phone. Valid phone format. |
| `fullName`  | no       | Fallback name — **Apple only returns the name on first authorization**      |
| `avatarUrl` | no       | Fallback photo URL (alias `photo` accepted). Apple never returns a photo.   |

```json
{
  "provider": "google",
  "idToken": "eyJhbGciOi...",
  "phone": "+14155550123"
}
```

**`200 OK`**

```json
{
  "success": true,
  "user": {
    "_id": "665f...",
    "email": "jane@example.com",
    "fullName": "Jane Doe",
    "avatarUrl": "https://lh3.googleusercontent.com/...",
    "phone": "+14155550123",
    "authProvider": "google",
    "providerId": "1078...",
    "language": "English"
  },
  "token": "<JWT>",
  "onboarding": { "isComplete": false, "hasChildren": false, "step": "ADD_CHILD" },
  "hasChildren": false,
  "isNew": true,
  "autoJoinedChildren": []
}
```

**Server behavior**

1. Verifies `idToken`. Invalid/expired → `401 INVALID_SOCIAL_TOKEN`.
2. Matches an existing user by `providerId`, else by `email`.
   - If matched by email (e.g. they signed up with email first), the social
     identity is **linked** to that account.
3. If no user exists, **creates** one from the verified profile, plus any
   client-supplied `phone` / fallback `fullName` / `avatarUrl`.
4. Backfills `fullName`, `avatarUrl`, `phone` on returning users when missing.
5. Returns `isNew: true` for a freshly created account, `false` for a returning one.

**Provider-specific notes**

- **Apple:** the email and name are only delivered on the **first** consent.
  Capture `fullName` (and forward it here) during that first flow; later
  sign-ins won't include it. If Apple yields no email for a brand-new user the
  request fails with `400 NO_PROVIDER_EMAIL`.
- **Google:** returns `email`, `name`, and `picture`, so `fullName`/`avatarUrl`
  in the body are optional.

**Errors:** `401 INVALID_SOCIAL_TOKEN`, `400 NO_PROVIDER_EMAIL`,
`400 UNSUPPORTED_PROVIDER`, `422 VALIDATION_ERROR`.

---

## 5. The authenticated user

### Get current user

`GET /api/auth/me` &nbsp;·&nbsp; **Auth required**

```json
{ "success": true, "user": { "_id": "665f...", "email": "jane@example.com", "fullName": "Jane Doe", "...": "..." } }
```

### Onboarding status

`GET /api/auth/onboarding-status` &nbsp;·&nbsp; **Auth required**

```json
{ "success": true, "data": { "isComplete": false, "hasChildren": false, "step": "ADD_CHILD" } }
```

`step` is `ADD_CHILD` until the user has at least one child, then `COMPLETED`.

### Profile stats

`GET /api/auth/me/stats` &nbsp;·&nbsp; **Auth required**

```json
{ "success": true, "data": { "childrenCount": 2, "caregiverCount": 1, "logsCount": 47 } }
```

### Sign out

`POST /api/auth/signout` &nbsp;·&nbsp; **Auth required** — returns `{ "success": true, "message": "Signed out successfully" }`. Client must discard the token.

---

## 6. Profile management

### Update profile

`PATCH /api/auth/me` &nbsp;·&nbsp; **Auth required**

All fields optional; send only what changed.

| Field       | Notes                          |
|-------------|--------------------------------|
| `fullName`  | trimmed                        |
| `phone`     | valid phone format             |
| `language`  | e.g. `"English"`               |
| `avatarUrl` | URL string                     |

```json
{ "fullName": "Jane A. Doe", "phone": "+14155550123" }
```

**`200 OK`** → `{ "success": true, "data": { "user": { "...": "..." } } }`

### Upload avatar (file)

`POST /api/auth/me/avatar` &nbsp;·&nbsp; **Auth required** &nbsp;·&nbsp; `multipart/form-data`

- Field name: **`avatar`** (image file).
- Stored as a base64 data URI on the user's `avatarUrl`.
- Max size governed by `MAX_AVATAR_BYTES` (default 2 MB).

**`200 OK`** → `{ "success": true, "data": { "user": { "...": "..." } } }`
**Errors:** `400 NO_FILE` (missing file).

### Change email

`PATCH /api/auth/me/email` &nbsp;·&nbsp; **Auth required**

| Field             | Required                          | Notes                                  |
|-------------------|-----------------------------------|----------------------------------------|
| `email`           | yes                               | New email                              |
| `currentPassword` | yes for password accounts         | Omit for social-only accounts (no password) |

```json
{ "email": "new@example.com", "currentPassword": "hunter2hunter" }
```

**Errors:** `401 INVALID_CREDENTIALS`, `409 EMAIL_EXISTS`, `422 VALIDATION_ERROR`.

---

## 7. Password reset

A two-step, email-based flow. Responses never reveal whether an email exists.

### Request reset

`POST /api/auth/forgot-password`

```json
{ "email": "jane@example.com" }
```

**`200 OK`** (always, regardless of account existence):

```json
{ "success": true, "message": "If an account exists for that email, a reset link has been sent" }
```

A token is emailed (valid for `PASSWORD_RESET_EXPIRES_MIN`, default 30 min).

### Submit new password

`POST /api/auth/reset-password`

```json
{ "token": "<token-from-email>", "password": "newpassword123" }
```

**`200 OK`** → returns a fresh `user` + `token` (auto sign-in):

```json
{ "success": true, "user": { "...": "..." }, "token": "<JWT>" }
```

**Errors:** `400 INVALID_RESET_TOKEN` (invalid/expired), `422 VALIDATION_ERROR` (password < 8).

---

## 8. Account data: export & delete

### Export data

`GET /api/auth/me/export` &nbsp;·&nbsp; **Auth required**

Returns a JSON attachment (`Content-Disposition: attachment`) containing the
account plus all related records (children, logs, appointments, vaccines,
milestones, insights, notifications, invites, …).

### Delete account

`DELETE /api/auth/me` &nbsp;·&nbsp; **Auth required**

Permanently deletes the user, their solely-owned children and all associated
data, memberships, notifications and settings.

```json
{ "success": true, "message": "Account deleted" }
```

> Irreversible. Confirm with the user before calling; clear the token afterward.

---

## 9. Error codes reference

| HTTP | code                   | Where                         | Meaning                                  |
|------|------------------------|-------------------------------|------------------------------------------|
| 400  | `BAD_REQUEST`          | signup / social               | Missing required fields                  |
| 400  | `NO_FILE`              | avatar upload                 | No image attached                        |
| 400  | `NO_PROVIDER_EMAIL`    | social                        | Provider returned no email (new user)    |
| 400  | `UNSUPPORTED_PROVIDER` | social                        | Provider not `google`/`apple`            |
| 400  | `INVALID_RESET_TOKEN`  | reset-password                | Token invalid or expired                 |
| 401  | `UNAUTHORIZED`         | protected routes              | No bearer token                          |
| 401  | `INVALID_TOKEN`        | protected routes              | Malformed/invalid JWT                    |
| 401  | `TOKEN_EXPIRED`        | protected routes              | Expired JWT                              |
| 401  | `INVALID_PASSWORD`     | signin                        | Wrong password                           |
| 401  | `INVALID_CREDENTIALS`  | change-email                  | Wrong current password                   |
| 401  | `INVALID_SOCIAL_TOKEN` | social                        | idToken failed verification              |
| 404  | `USER_NOT_FOUND`       | signin / protected            | No such account                          |
| 409  | `EMAIL_EXISTS`         | signup / change-email         | Email already registered                 |
| 422  | `VALIDATION_ERROR`     | any validated route           | Field validation failed (see `errors`)   |
| 429  | `TOO_MANY_REQUESTS`    | rate-limited routes           | Slow down                                |

---

## 10. Recommended client flow

```
App launch
  └─ token in secure storage?
       ├─ no  → show auth screen
       └─ yes → GET /api/auth/me
                  ├─ 200 → check onboarding.step
                  │          ├─ ADD_CHILD  → onboarding
                  │          └─ COMPLETED  → home
                  └─ 401 → clear token → auth screen

Auth screen
  ├─ Email sign up   → POST /api/auth/signup   → store token
  ├─ Email sign in   → POST /api/auth/signin   → store token
  └─ Google / Apple  → native OAuth → idToken
                        → POST /api/auth/social → store token
                           └─ isNew === true → first-time user

After auth (any path)
  └─ store token → use onboarding.step / hasChildren to route
```

### Endpoint summary

| Method | Path                          | Auth | Purpose                       |
|--------|-------------------------------|:----:|-------------------------------|
| POST   | `/api/auth/signup`            |  —   | Email registration           |
| POST   | `/api/auth/signin` (`/login`) |  —   | Email login                  |
| POST   | `/api/auth/social`            |  —   | Google/Apple register + login|
| POST   | `/api/auth/signout`           |  ✓   | Sign out (client clears token)|
| GET    | `/api/auth/me`                |  ✓   | Current user                 |
| PATCH  | `/api/auth/me`                |  ✓   | Update profile               |
| POST   | `/api/auth/me/avatar`         |  ✓   | Upload avatar (multipart)    |
| PATCH  | `/api/auth/me/email`          |  ✓   | Change email                 |
| GET    | `/api/auth/onboarding-status` |  ✓   | Onboarding state             |
| GET    | `/api/auth/me/stats`          |  ✓   | Profile counts               |
| GET    | `/api/auth/me/export`         |  ✓   | Export account data          |
| DELETE | `/api/auth/me`                |  ✓   | Delete account               |
| POST   | `/api/auth/forgot-password`   |  —   | Request password reset       |
| POST   | `/api/auth/reset-password`    |  —   | Set new password             |
