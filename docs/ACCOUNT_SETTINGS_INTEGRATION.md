# Account Settings Integration Guide

Client integration reference for the NestNote **account settings** screens:
**Edit Profile**, **Change Password**, and **Delete Account**.

- **Base URL:** `https://<your-host>/api`
- **Auth routes prefix:** `/api/auth`
- **Content type:** `application/json` (except avatar upload — `multipart/form-data`)
- **Auth scheme:** `Authorization: Bearer <JWT>` (all endpoints below require it)

---

## Table of contents

1. [Conventions](#1-conventions)
2. [Edit profile](#2-edit-profile)
   - [Update profile fields](#21-update-profile-fields)
   - [Upload / change avatar](#22-upload--change-avatar)
   - [Change email](#23-change-email)
3. [Change password](#3-change-password)
4. [Delete account](#4-delete-account)
5. [Error codes reference](#5-error-codes-reference)

---

## 1. Conventions

### Success envelope

```json
{
  "success": true,
  "data": { "...": "..." }
}
```

Some endpoints also include a `message` string.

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
    { "msg": "New password must be at least 8 characters long", "path": "newPassword", "location": "body" }
  ]
}
```

### Authentication

Every endpoint in this guide is protected. Send the JWT obtained at sign-in:

```
Authorization: Bearer <JWT>
```

Missing/invalid/expired tokens return `401` with codes `UNAUTHORIZED`,
`INVALID_TOKEN`, or `TOKEN_EXPIRED`.

---

## 2. Edit profile

### 2.1 Update profile fields

Update the user's editable profile fields. All fields are optional — send only
what changed.

| Method | Path |
|--------|--------------|
| `PATCH` | `/api/auth/me` |

**Body**

| Field | Type | Notes |
|-----------|--------|--------------------------------|
| `fullName` | string | Trimmed |
| `phone` | string | Must be a valid mobile number |
| `language` | string | e.g. `"English"` |
| `avatarUrl` | string | Image URL (use the upload endpoint for files) |

**Request**

```http
PATCH /api/auth/me
Authorization: Bearer <JWT>
Content-Type: application/json

{
  "fullName": "Aisha Khan",
  "phone": "+14155550123",
  "language": "English"
}
```

**Response `200`**

```json
{
  "success": true,
  "data": {
    "user": {
      "_id": "665f...",
      "email": "aisha@example.com",
      "fullName": "Aisha Khan",
      "phone": "+14155550123",
      "language": "English",
      "avatarUrl": null,
      "isPremium": false
    }
  }
}
```

> To read the current profile, use `GET /api/auth/me` (returns `{ success, user }`)
> or `GET /api/profile/summary` for the richer profile screen payload.

---

### 2.2 Upload / change avatar

Uploads an image and stores it on the user. Send as `multipart/form-data` with
the field name **`avatar`**.

| Method | Path |
|--------|---------------------|
| `POST` | `/api/auth/me/avatar` |

**Request**

```http
POST /api/auth/me/avatar
Authorization: Bearer <JWT>
Content-Type: multipart/form-data

avatar=<file>
```

**Response `200`** — `{ "success": true, "data": { "user": { ...with avatarUrl } } }`

Errors: `400 NO_FILE` if no file is attached.

---

### 2.3 Change email

Changing email requires the current password for email/password accounts.
Social-only accounts (no password set) may change email without one.

| Method | Path |
|--------|--------------------|
| `PATCH` | `/api/auth/me/email` |

**Body**

| Field | Type | Required | Notes |
|-------------------|--------|----------|----------------------------------|
| `email` | string | yes | New, valid email |
| `currentPassword` | string | conditional | Required if the account has a password |

**Response `200`** — `{ "success": true, "data": { "user": { ... } } }`

Errors: `401 INVALID_CREDENTIALS`, `409 EMAIL_EXISTS`.

---

## 3. Change password

For a **signed-in** user. Email/password accounts must supply their current
password. Social-only accounts (Google/Apple with no password yet) may set a
password for the first time **without** `currentPassword`.

> This is different from the unauthenticated reset flow
> (`POST /api/auth/forgot-password` → `POST /api/auth/reset-password`), which is
> used when the user is locked out.

| Method | Path |
|--------|-----------------------|
| `PATCH` | `/api/auth/me/password` |

**Body**

| Field | Type | Required | Notes |
|-------------------|--------|-------------|------------------------------------------|
| `newPassword` | string | yes | Minimum 8 characters |
| `currentPassword` | string | conditional | Required if the account already has a password; must be correct and different from `newPassword` |

**Request**

```http
PATCH /api/auth/me/password
Authorization: Bearer <JWT>
Content-Type: application/json

{
  "currentPassword": "oldPass123",
  "newPassword": "newSecurePass456"
}
```

**Response `200`**

```json
{
  "success": true,
  "message": "Password updated successfully",
  "data": {
    "user": { "_id": "665f...", "email": "aisha@example.com", "fullName": "Aisha Khan" }
  }
}
```

**Errors**

| Status | Code | When |
|--------|------|------|
| `422` | `VALIDATION_ERROR` | `newPassword` missing or shorter than 8 chars |
| `401` | `INVALID_CREDENTIALS` | `currentPassword` missing or incorrect (password accounts) |
| `400` | `SAME_PASSWORD` | New password equals the current password |
| `404` | `USER_NOT_FOUND` | User no longer exists |

> The existing JWT remains valid after a password change (tokens are not
> invalidated server-side). Keep using the same token, or re-authenticate if you
> prefer a fresh session.

---

## 4. Delete account

Permanently deletes the authenticated user. Children **solely owned** by the
user are removed along with all of their data (logs, appointments, visit preps,
vaccines, milestones, insights, digests, notifications, invites). The user's own
memberships, notifications, and settings are also removed. Shared children owned
by another caregiver are **not** deleted.

> **Irreversible.** Recommend a confirmation dialog and, optionally, prompting
> the user to export their data first via `GET /api/auth/me/export`.

| Method | Path |
|--------|--------------|
| `DELETE` | `/api/auth/me` |

**Request**

```http
DELETE /api/auth/me
Authorization: Bearer <JWT>
```

**Response `200`**

```json
{
  "success": true,
  "message": "Account deleted"
}
```

After a successful delete, clear the stored token locally and route the user to
the sign-in / onboarding screen.

Errors: `404 USER_NOT_FOUND`.

---

## 5. Error codes reference

| Code | Status | Meaning |
|---------------------|--------|------------------------------------------|
| `VALIDATION_ERROR` | 422 | Body failed validation (see `errors[]`) |
| `INVALID_CREDENTIALS` | 401 | Current password missing/incorrect |
| `SAME_PASSWORD` | 400 | New password equals current password |
| `EMAIL_EXISTS` | 409 | Email already in use by another account |
| `NO_FILE` | 400 | Avatar upload without a file |
| `USER_NOT_FOUND` | 404 | Authenticated user not found |
| `UNAUTHORIZED` | 401 | Missing token |
| `INVALID_TOKEN` | 401 | Malformed/invalid token |
| `TOKEN_EXPIRED` | 401 | Token expired |

---

## Endpoint summary

| Feature | Method | Endpoint |
|----------------------|---------|------------------------|
| Read profile | `GET` | `/api/auth/me` |
| Profile summary | `GET` | `/api/profile/summary` |
| Edit profile fields | `PATCH` | `/api/auth/me` |
| Upload avatar | `POST` | `/api/auth/me/avatar` |
| Change email | `PATCH` | `/api/auth/me/email` |
| **Change password** | `PATCH` | `/api/auth/me/password` |
| Export data | `GET` | `/api/auth/me/export` |
| **Delete account** | `DELETE`| `/api/auth/me` |
