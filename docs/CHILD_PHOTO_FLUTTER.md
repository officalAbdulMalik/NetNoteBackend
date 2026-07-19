# Add Child + Profile Picture — Flutter Integration

This guide explains how the Flutter app creates a child and sets the child's
profile picture.

There are **two ways** to provide a photo:

1. **Multipart upload** — send an actual image file. The backend stores it and
   returns the child with `photoUrl` populated.
2. **JSON string** — send a `photoUrl` you already have (e.g. an external URL).

Base URL examples:

```text
Local:   http://localhost:3000
Vercel:  https://your-backend-domain.vercel.app
```

Auth header (all child APIs require auth):

```http
Authorization: Bearer <JWT_TOKEN>
```

Standard response envelope:

```json
{ "success": true, "child": { ... } }
```

```json
{ "success": false, "error": "Human message", "code": "MACHINE_CODE" }
```

---

## How photos are stored

The uploaded image is saved as a file on the server's disk (under `uploads/children/`)
and the child document's `photoUrl` field stores the **URL to that file**, not
the image bytes. This requires a persistent filesystem, which the VPS deployment
provides (this no longer works on Vercel's ephemeral filesystem — see note below).

`photoUrl` therefore looks like a normal URL:

```text
https://api.feedwink.com/uploads/children/1b6e2f0a-....jpg
```

In Flutter you can render it directly with `NetworkImage` — no base64 decoding needed:

```dart
import 'package:flutter/material.dart';

Widget childAvatar(String? photoUrl) {
  if (photoUrl == null || photoUrl.isEmpty) {
    return const CircleAvatar(child: Icon(Icons.child_care));
  }
  return CircleAvatar(backgroundImage: NetworkImage(photoUrl));
}
```

> Existing records created before this change may still contain a
> `data:image/...;base64,...` string. Keep a fallback for that shape if your
> app has older cached data, but new uploads always return a plain URL.

### Limits

- Only image MIME types are accepted (`image/*`); anything else → `400 INVALID_FILE_TYPE`.
- Max file size is controlled by `MAX_AVATAR_BYTES` (default **2 MB**). Exceeding
  it → `400` (`LIMIT_FILE_SIZE` / `UPLOAD_ERROR`).
- Compress/resize large camera images on the device before uploading.

---

## 1. Create a child (with optional photo)

### Endpoint

```http
POST /api/children/create
```

### Required fields

- `name`
- `dateOfBirth` (ISO 8601, e.g. `2025-01-15`)
- `gender` (`Boy` | `Girl` | `Other`)
- `scheduleRegion` (`us` | `pk` | `gb` | `ae` | `who`)

### Optional fields

- `birthWeightKg`, `birthHeight`, `weightUnit` (`KG`|`LB`), `heightUnit` (`CM`|`IN`)
- `healthNotes`
- `photo` (multipart file) **or** `photoUrl` (string)

### Option A — multipart/form-data (image file)

```http
POST /api/children/create
Authorization: Bearer <JWT>
Content-Type: multipart/form-data

name=Sofia
dateOfBirth=2025-01-15
gender=Girl
scheduleRegion=who
photo=<binary image file, field name "photo">
```

### Option B — application/json (no file / external URL)

```http
POST /api/children/create
Authorization: Bearer <JWT>
Content-Type: application/json

{
  "name": "Sofia",
  "dateOfBirth": "2025-01-15",
  "gender": "Girl",
  "scheduleRegion": "who",
  "photoUrl": "https://example.com/sofia.jpg"
}
```

### Success response (201)

```json
{
  "success": true,
  "child": {
    "_id": "child-id",
    "name": "Sofia",
    "dateOfBirth": "2025-01-15T00:00:00.000Z",
    "gender": "Girl",
    "scheduleRegion": "who",
    "photoUrl": "https://api.feedwink.com/uploads/children/1b6e2f0a-....jpg",
    "createdBy": "user-id"
  }
}
```

The creator is automatically added as an **admin** caregiver.

### Errors

| HTTP | code | Meaning |
|------|------|---------|
| 400 | `MISSING_FIELDS` | a required field is missing |
| 400 | `INVALID_FILE_TYPE` | uploaded file is not an image |
| 400 | `UPLOAD_ERROR` / `LIMIT_FILE_SIZE` | file too large or upload failed |
| 401 | `UNAUTHORIZED` / `TOKEN_EXPIRED` | auth issue |

---

## 2. Update / replace a child's photo

Use this to change the photo later. Admin role required.

### Endpoint

```http
POST /api/children/:childId/photo
```

### Request (multipart/form-data)

```http
POST /api/children/<childId>/photo
Authorization: Bearer <JWT>
Content-Type: multipart/form-data

photo=<binary image file, field name "photo">
```

### Success response (200)

```json
{
  "success": true,
  "child": {
    "_id": "child-id",
    "name": "Sofia",
    "photoUrl": "https://api.feedwink.com/uploads/children/9f3c1d22-....png"
  }
}
```

### Errors

| HTTP | code | Meaning |
|------|------|---------|
| 400 | `NO_FILE` | no `photo` file in the request |
| 400 | `INVALID_FILE_TYPE` | uploaded file is not an image |
| 400 | `UPLOAD_ERROR` / `LIMIT_FILE_SIZE` | file too large or upload failed |
| 403 | (access) | caller is not an admin of this child |

---

## 3. Flutter examples

### 3.1 Create a child with a photo (multipart)

```dart
import 'dart:convert';
import 'package:http/http.dart' as http;

Future<Map<String, dynamic>> createChildWithPhoto({
  required String baseUrl,
  required String jwt,
  required String name,
  required String dateOfBirthIso, // e.g. '2025-01-15'
  required String gender,         // 'Boy' | 'Girl' | 'Other'
  required String scheduleRegion, // 'us' | 'pk' | 'gb' | 'ae' | 'who'
  String? photoFilePath,          // optional local image path
}) async {
  final uri = Uri.parse('$baseUrl/api/children/create');
  final request = http.MultipartRequest('POST', uri)
    ..headers['Authorization'] = 'Bearer $jwt'
    ..fields['name'] = name
    ..fields['dateOfBirth'] = dateOfBirthIso
    ..fields['gender'] = gender
    ..fields['scheduleRegion'] = scheduleRegion;

  if (photoFilePath != null) {
    request.files.add(
      await http.MultipartFile.fromPath('photo', photoFilePath),
    );
  }

  final streamed = await request.send();
  final response = await http.Response.fromStream(streamed);
  final body = jsonDecode(response.body) as Map<String, dynamic>;

  if (response.statusCode != 201 || body['success'] != true) {
    throw Exception(body['error'] ?? 'Failed to create child');
  }
  return body['child'] as Map<String, dynamic>;
}
```

### 3.2 Create a child without a photo (JSON)

```dart
Future<Map<String, dynamic>> createChild({
  required String baseUrl,
  required String jwt,
  required Map<String, dynamic> data, // name, dateOfBirth, gender, scheduleRegion...
}) async {
  final response = await http.post(
    Uri.parse('$baseUrl/api/children/create'),
    headers: {
      'Authorization': 'Bearer $jwt',
      'Content-Type': 'application/json',
    },
    body: jsonEncode(data),
  );

  final body = jsonDecode(response.body) as Map<String, dynamic>;
  if (response.statusCode != 201 || body['success'] != true) {
    throw Exception(body['error'] ?? 'Failed to create child');
  }
  return body['child'] as Map<String, dynamic>;
}
```

### 3.3 Update the photo later

```dart
Future<Map<String, dynamic>> updateChildPhoto({
  required String baseUrl,
  required String jwt,
  required String childId,
  required String photoFilePath,
}) async {
  final uri = Uri.parse('$baseUrl/api/children/$childId/photo');
  final request = http.MultipartRequest('POST', uri)
    ..headers['Authorization'] = 'Bearer $jwt'
    ..files.add(await http.MultipartFile.fromPath('photo', photoFilePath));

  final streamed = await request.send();
  final response = await http.Response.fromStream(streamed);
  final body = jsonDecode(response.body) as Map<String, dynamic>;

  if (response.statusCode != 200 || body['success'] != true) {
    throw Exception(body['error'] ?? 'Failed to update photo');
  }
  return body['child'] as Map<String, dynamic>;
}
```

---

## 4. Picking an image in Flutter

```yaml
dependencies:
  image_picker: ^1.0.0
  http: ^1.2.0
```

```dart
import 'package:image_picker/image_picker.dart';

final picker = ImagePicker();
final picked = await picker.pickImage(
  source: ImageSource.gallery,
  maxWidth: 1024,     // resize before upload to stay under 2 MB
  imageQuality: 80,
);

if (picked != null) {
  await createChildWithPhoto(
    baseUrl: baseUrl,
    jwt: jwt,
    name: 'Sofia',
    dateOfBirthIso: '2025-01-15',
    gender: 'Girl',
    scheduleRegion: 'who',
    photoFilePath: picked.path,
  );
}
```

---

## 5. Notes

- The `photo` multipart field name **must** be exactly `photo`.
- `photoUrl` in the response is always a plain `https://...` URL — either one
  the backend generated from an uploaded file, or one you passed directly in
  `photoUrl`. No base64 decoding needed on the client.
- Storage is local disk on the VPS. If this later moves to object storage
  (S3 / Firebase Storage / Cloudinary), only the backend changes — the API
  contract and `photoUrl` field stay the same (still a plain URL).
