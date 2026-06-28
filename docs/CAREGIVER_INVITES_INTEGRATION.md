# Caregiver Invites — Direct Assignment Integration Guide

How the caregiver invite flow works after the **direct assignment** change, and
how the Flutter app should integrate with it.

> **What changed:** There is no longer a manual "accept invite" step. When an
> admin invites someone, the backend assigns the child to them automatically.
> - **Existing user** (email already in the DB) → added to the care team
>   immediately. They just get a notification + email.
> - **New user** (email not in the DB) → the invite is stored, and the child is
>   assigned **automatically the moment they sign up** with that email. They skip
>   the "add a child" onboarding screen.
>
> This supersedes the older accept/reject based flow in
> `INVITES_FLUTTER_INTEGRATION.md`.

---

## Conventions

Base URLs:

```text
Local:   http://localhost:3000
Vercel:  https://your-backend-domain.vercel.app
```

Auth header for protected endpoints:

```http
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

Response envelope:

```json
{ "success": true, "data": { } }
```

```json
{ "success": false, "error": "Human readable message", "code": "MACHINE_CODE" }
```

Roles (`role` is required when sending an invite):

| Role          | Capability                                |
| ------------- | ----------------------------------------- |
| `admin`       | Manage caregivers and baby data           |
| `contributor` | Add logs and notes                        |
| `viewer`      | Read only                                 |

---

## Flow overview

```
Admin sends invite  ──►  POST /api/invites/:childId
                              │
              ┌───────────────┴────────────────┐
              │                                 │
   email IS in DB (existing)        email NOT in DB (new)
              │                                 │
   FamilyMember created NOW         pending CaregiverInvite stored
   invite status = accepted         onboarding email sent
   in-app notification + email                  │
   delivery: direct_assignment       invitee signs up with that email
              │                                 │
   user already has access          autoAcceptInvitesForUser() runs on signup
                                     FamilyMember created, invite accepted
                                     hasChildren = true → skip baby onboarding
```

---

## 1. Send an invite

Called from the caregivers screen when an admin adds someone. Requires the caller
to be an **admin** of that child (`requireAdmin` middleware).

### Request

```http
POST /api/invites/:childId
Authorization: Bearer <JWT_TOKEN>
Content-Type: application/json
```

```json
{
  "email": "caregiver@example.com",
  "role": "contributor"
}
```

### Response — existing user (assigned immediately)

`201 Created`

```json
{
  "success": true,
  "data": {
    "inviteId": "b1f2...",
    "status": "accepted",
    "expiresAt": "2026-07-01T12:00:00.000Z",
    "recipientExists": true,
    "assigned": true,
    "delivery": "direct_assignment"
  }
}
```

### Response — new user (will be assigned on signup)

`201 Created`

```json
{
  "success": true,
  "data": {
    "inviteId": "c4d5...",
    "status": "pending",
    "expiresAt": "2026-07-01T12:00:00.000Z",
    "recipientExists": false,
    "assigned": false,
    "delivery": "email_link"
  }
}
```

### Key response fields

| Field             | Meaning                                                              |
| ----------------- | ------------------------------------------------------------------- |
| `recipientExists` | `true` if the email already had an account.                         |
| `assigned`        | `true` if the child was assigned right now (existing user).         |
| `delivery`        | `direct_assignment` (existing) or `email_link` (new user).          |
| `status`          | `accepted` (existing) or `pending` (new user).                      |

### Suggested Flutter UI copy

```dart
final data = res['data'];
if (data['assigned'] == true) {
  toast('${email} was added to the care team.');
} else {
  toast('We emailed ${email} an invite. They\'ll get access when they sign up.');
}
```

### Errors

| HTTP | `code`              | When                                                |
| ---- | ------------------- | --------------------------------------------------- |
| 400  | `VALIDATION_ERROR`  | Invalid email or role.                              |
| 403  | (auth)              | Caller is not an admin of this child.               |
| 404  | `CHILD_NOT_FOUND`   | `:childId` does not exist.                           |
| 409  | `ALREADY_MEMBER`    | Existing user is already an active caregiver.        |
| 409  | `INVITE_PENDING`    | New user already has a pending invite for this child.|

---

## 2. New user signup — automatic assignment

No extra call is needed. When a previously-invited email signs up, the backend
auto-assigns every matching pending invite and skips onboarding.

This applies to **all** account-creation endpoints:

```http
POST /api/auth/signup     # email + password
POST /api/auth/social     # google / apple (first time only)
```

### Signup response

```json
{
  "success": true,
  "user": { "_id": "...", "email": "caregiver@example.com", "activeChildId": "child-123" },
  "token": "<JWT>",
  "onboarding": { "isComplete": true, "hasChildren": true, "step": "COMPLETED" },
  "hasChildren": true,
  "autoJoinedChildren": [
    { "childId": "child-123", "role": "contributor" }
  ]
}
```

### Flutter routing rule

```dart
final res = await api.signup(email: email, password: pw, name: name);

// If the backend already attached children via an invite, go straight to home.
if (res['hasChildren'] == true) {
  goToHome();              // skip the "add a child" onboarding screen
} else {
  goToAddChildOnboarding();
}
```

`autoJoinedChildren` is informational — you can show a banner like
*"You've been added to Aria's care team."* It is `[]` when there were no invites.

### Notes

- Only **pending, non-expired** invites are auto-accepted.
- Auto-assignment runs for new social sign-ins (`isNew: true`) too.
- The email used at signup must match the invited email (case-insensitive).

---

## 3. In-app notification (existing user)

When an existing user is added, an in-app notification is created in their feed
(category `caregiverActivity`). It is **informational** — there is no accept
button anymore.

```json
{
  "category": "caregiverActivity",
  "title": "Sara added you to Aria's care team",
  "subtitle": "You now have contributor access.",
  "actions": [
    { "label": "Open Aria", "actionType": "view_child", "payload": { "childId": "child-123", "role": "contributor" } }
  ]
}
```

Fetch it via the notifications feed (see `NOTIFICATIONS_API_FLUTTER.md`). Handle
the `view_child` action by switching the active child and navigating home:

```dart
if (action.actionType == 'view_child') {
  await api.setActiveChild(action.payload['childId']);
  goToHome();
}
```

> **Email is fail-soft.** If the email provider errors, the assignment + in-app
> notification still succeed; the request never fails because of email.

---

## 4. Admin management endpoints (unchanged)

These continue to work for the admin managing a child's invites/caregivers.

| Method & path                                         | Purpose                                  |
| ----------------------------------------------------- | ---------------------------------------- |
| `GET /api/invites/:childId?status=pending`            | List invites (filter by status or `all`).|
| `PATCH /api/invites/:childId/invites/:inviteId`       | Change a pending invite's role.          |
| `POST /api/invites/:childId/invites/:inviteId/resend` | Resend a pending/expired invite email.   |
| `DELETE /api/invites/:childId/invites/:inviteId`      | Cancel a pending invite.                 |

> Only **new-user (pending)** invites are meaningful to update/resend/cancel —
> existing-user invites are already `accepted` on creation.

`status` filter values: `pending`, `accepted`, `rejected`, `cancelled`,
`expired`, `all`.

---

## 5. Deprecated endpoints

These still exist for backward compatibility but are **not needed** in the
direct-assignment flow. New clients should not call them.

| Endpoint                       | Status                                                       |
| ------------------------------ | ----------------------------------------------------------- |
| `POST /api/invites/accept`     | Deprecated — assignment is automatic. Still works by token. |
| `POST /api/invites/reject`     | Deprecated — there is no pending state to reject for users. |
| `GET /api/invites/me/received` | Will normally be empty; pending invites resolve at signup.  |
| `GET /api/invites/preview/:token` | Optional — for an invite landing screen before signup.   |

---

## 6. End-to-end test checklist

**Existing user**
1. Create user B (`caregiver@example.com`).
2. As admin A, `POST /api/invites/:childId` with B's email → `assigned: true`.
3. Sign in as B → `GET /api/auth/onboarding-status` shows `hasChildren: true`.
4. B sees the child in their list and an in-app notification.
5. Re-invite B → `409 ALREADY_MEMBER`.

**New user**
1. As admin A, invite `new@example.com` → `assigned: false`, `status: pending`.
2. `POST /api/auth/signup` with `new@example.com`.
3. Signup response has `hasChildren: true` and `autoJoinedChildren: [{ childId, role }]`.
4. App routes straight to home (no add-child onboarding).
5. Re-invite same email before signup → `409 INVITE_PENDING`.

---

## Reference

| Concern                | File                                          |
| ---------------------- | --------------------------------------------- |
| Send / auto-accept     | `src/services/invites.service.js`             |
| Signup wiring          | `src/services/auth.service.js`                |
| Invite endpoints       | `src/routes/invites.routes.js`                |
| Emails                 | `src/services/email.service.js`               |
| Notifications          | `src/services/notification.service.js`        |
</content>
</invoke>
