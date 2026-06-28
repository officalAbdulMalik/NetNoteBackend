# Caregivers & Invites — Integration Guide

Backend reference for the **Caregivers** screen (child chips, active caregivers list,
role management, pending invites, send/accept/reject/cancel).

All endpoints (except the public invite preview) require a Bearer token:

```
Authorization: Bearer <JWT>
```

Standard response envelope:

```jsonc
// success
{ "success": true, "data": ... }      // or "members" / "children" for some legacy endpoints
// error
{ "success": false, "error": "Human message", "code": "MACHINE_CODE" }
```

## Roles & permissions

| Role          | Can do |
|---------------|--------|
| `admin`       | Everything: edit child, manage caregivers, send/cancel/update/resend invites |
| `contributor` | Add logs/notes, read |
| `viewer`      | Read only |

- Admin-only actions are guarded by `requireAdmin`.
- Read/list endpoints accept any active member of the child.
- A child always keeps **at least one admin** — removing/leaving as the last admin returns `400 LAST_ADMIN_REMOVAL`.

---

## 1. Child chips (top of screen)

Switch between the user's children.

```
GET /api/children/get
```

```jsonc
{
  "success": true,
  "children": [
    { "child": { "_id": "...", "name": "Sofia", "photoUrl": null }, "role": "admin" },
    { "child": { "_id": "...", "name": "Adam",  "photoUrl": null }, "role": "admin" }
  ]
}
```

Use the selected `child._id` as `:childId` in every call below.

---

## 2. Active Caregivers list

```
GET /api/children/:childId/members
```

```jsonc
{
  "success": true,
  "members": [
    {
      "_id": "membership-id",
      "childId": "...",
      "role": "contributor",
      "isActive": true,
      "joinedAt": "2026-06-27T...",
      "userId": { "_id": "user-id", "fullName": "Nanny Aisha", "email": "...", "avatarUrl": null }
    }
  ]
}
```

Client rendering tips:
- **"N Total"** = `members.length`.
- **"(Me)"** badge = `member.userId._id === currentUser._id`.
- The shield icon vs. 3-dot menu = show the menu for everyone except the current user (and never allow editing yourself).
- The green/grey presence dot is **not** backed yet (see *Not included* below).

### Change a caregiver's role  *(admin)*

```
PATCH /api/children/:childId/members/:userId
Body: { "role": "admin" | "contributor" | "viewer" }
```

### Remove a caregiver  *(admin)*

```
DELETE /api/children/:childId/members/:userId
```

### Leave a child's care team  *(any member, self-removal)*

```
DELETE /api/children/:childId/leave
```

Both removal endpoints return `400 LAST_ADMIN_REMOVAL` if it would leave the child with no admin.

---

## 3. Pending Invites

### List invites  *(admin)*

```
GET /api/invites/:childId                 # defaults to status=pending
GET /api/invites/:childId?status=accepted # pending | accepted | rejected | cancelled | expired | all
```

```jsonc
{
  "success": true,
  "data": [
    {
      "_id": "invite-id",
      "childId": "...",
      "email": "uncle.joe@email.com",
      "role": "viewer",
      "status": "pending",
      "expiresAt": "2026-06-30T...",
      "createdAt": "2026-06-27T...",
      "invitedBy": { "_id": "...", "fullName": "Dad", "email": "..." }
    }
  ]
}
```
> The raw `token` is never returned by list endpoints — it is only delivered to the
> invitee via the invite email/deep link.

### Send an invite ( + button )  *(admin)*

```
POST /api/invites/:childId
Body: { "email": "sarah.helper@care.com", "role": "contributor" }
```

```jsonc
{ "success": true, "data": { "inviteId": "...", "status": "pending", "expiresAt": "..." } }
```

Errors: `409 ALREADY_MEMBER`, `409 INVITE_PENDING`, `422 VALIDATION_ERROR`.

### Update a pending invite's role  *(admin)*

```
PATCH /api/invites/:childId/invites/:inviteId
Body: { "role": "viewer" }
```
`409 INVITE_NOT_PENDING` if the invite was already accepted/cancelled/etc.

### Resend an invite  *(admin)*

```
POST /api/invites/:childId/invites/:inviteId/resend
```
Generates a **new token**, extends expiry by 72h, and re-sends the email. Old link stops working.
Allowed only for `pending` or `expired` invites (`409 INVITE_NOT_RESENDABLE` otherwise).

### Cancel an invite ( Cancel button )  *(admin)*

```
DELETE /api/invites/:childId/invites/:inviteId
```
Sets status to `cancelled`. `409 INVITE_NOT_PENDING` if it isn't pending.

---

## 4. Invitee side (accept / reject)

The invitee receives a deep link `nestnote://invite?token=<token>` (currently logged by the
mock email service — wire a real provider in `src/services/email.service.js`).

### Public preview (invite landing screen, no auth)

```
GET /api/invites/preview/:token
```

```jsonc
{ "success": true, "data": {
  "childName": "Sofia", "childPhoto": null,
  "inviterName": "Dad", "inviterAvatar": null,
  "role": "contributor", "expiresAt": "..."
}}
```

### List invites addressed to me (inbox)  *(auth)*

```
GET /api/invites/me/received
```
Returns pending, non-expired invites whose email matches the logged-in user, with child + inviter populated.

### Accept  *(auth)*

```
POST /api/invites/accept
Body: { "token": "<token>" }
```
Adds the user as a `FamilyMember` with the invited role. Returns `{ childId, role }`.

### Reject / decline  *(auth)*

```
POST /api/invites/reject
Body: { "token": "<token>" }
```
Returns `{ childId, status: "rejected" }`.

Both require the logged-in user's email to match the invite (`403 WRONG_EMAIL`),
and a valid pending, non-expired token (`404 INVITE_NOT_FOUND`, `410 INVITE_EXPIRED`).

---

## Error codes reference

| HTTP | code | Meaning |
|------|------|---------|
| 400 | `CHILD_ID_REQUIRED` | childId missing |
| 400 | `LAST_ADMIN_REMOVAL` | would leave child with no admin |
| 401 | `UNAUTHORIZED` / `TOKEN_EXPIRED` / `INVALID_TOKEN` | auth issue |
| 403 | `FORBIDDEN` | role not allowed for this child |
| 403 | `WRONG_EMAIL` | invite email ≠ logged-in user |
| 404 | `INVITE_NOT_FOUND` | bad/missing invite or token |
| 409 | `ALREADY_MEMBER` | invitee already on the team |
| 409 | `INVITE_PENDING` | duplicate pending invite for that email |
| 409 | `INVITE_NOT_PENDING` / `INVITE_NOT_RESENDABLE` | invalid state transition |
| 410 | `INVITE_EXPIRED` | token past `expiresAt` |
| 422 | `VALIDATION_ERROR` | body validation failed (see `errors[]`) |

---

## End-to-end flow (matches the screen)

```
Admin                                   Invitee
-----                                    -------
POST /api/invites/:childId  ───────────► (email/deep link with token)
                                         GET  /api/invites/preview/:token   (landing)
                                         GET  /api/invites/me/received      (inbox)
                                         POST /api/invites/accept           (or /reject)
GET  /api/children/:childId/members  ◄── now includes the new caregiver
PATCH .../members/:userId   (role)
DELETE .../members/:userId  (remove)
```

---

## Not included (intentionally) / follow-ups

- **Online/offline presence dot** — needs a `lastSeenAt` on `User` updated by the `protect`
  middleware (fire-and-forget) and surfaced in the members payload. Not built to avoid a
  DB write on every request; add when presence is a confirmed requirement.
- **TTL note:** `CaregiverInvite` has a TTL index on `expiresAt`, so accepted/rejected
  invites are auto-purged ~72h after creation. Membership lives in `FamilyMember`, so this
  only affects invite history. Increase/remove the TTL if you need a permanent audit trail.
- **Real invite emails** — `email.service.js` is a console mock; plug in an SMTP/provider.
