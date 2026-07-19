/**
 * Local-disk storage for uploaded images (avatars, child photos).
 *
 * Replaces the old base64-in-MongoDB approach. The VPS deployment has a
 * persistent filesystem (unlike Vercel's ephemeral one), so files are saved
 * under uploads/<subdir>/ and served statically; only the path is stored in
 * the DB.
 */
const fs = require('fs');
const path = require('path');
const { randomUUID } = require('crypto');

const UPLOAD_ROOT = path.join(__dirname, '..', '..', 'uploads');

const EXTENSION_BY_MIME = {
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'image/heic': 'heic',
    'image/heif': 'heif'
};

const extensionForMime = (mimetype) => EXTENSION_BY_MIME[mimetype] || 'jpg';

/**
 * Saves an image buffer to uploads/<subdir>/<uuid>.<ext> and returns the
 * public-facing relative path, e.g. "/uploads/children/<uuid>.jpg".
 */
const saveImage = (buffer, mimetype, subdir) => {
    const dir = path.join(UPLOAD_ROOT, subdir);
    fs.mkdirSync(dir, { recursive: true });

    const filename = `${randomUUID()}.${extensionForMime(mimetype)}`;
    fs.writeFileSync(path.join(dir, filename), buffer);

    return `/uploads/${subdir}/${filename}`;
};

/**
 * Best-effort delete of a previously stored local upload. Accepts either a
 * relative path ("/uploads/children/x.jpg") or an absolute URL pointing at
 * this server ("https://host/uploads/children/x.jpg"). No-op for external
 * URLs, base64 data URIs, or anything that doesn't resolve inside uploads/.
 */
const deleteImageIfLocal = (storedUrl) => {
    if (!storedUrl) return;
    const marker = '/uploads/';
    const idx = storedUrl.indexOf(marker);
    if (idx === -1) return;

    const filePath = path.join(UPLOAD_ROOT, storedUrl.slice(idx + marker.length));
    if (!filePath.startsWith(UPLOAD_ROOT)) return; // guard against path traversal

    fs.unlink(filePath, (err) => {
        if (err && err.code !== 'ENOENT') {
            console.error('Failed to delete old upload:', err.message);
        }
    });
};

/** Turns a stored relative path into an absolute URL the client can load directly. */
const toAbsoluteUrl = (req, relativePath) => {
    if (!relativePath || !relativePath.startsWith('/uploads/')) return relativePath;
    return `${req.protocol}://${req.get('host')}${relativePath}`;
};

module.exports = { UPLOAD_ROOT, saveImage, deleteImageIfLocal, toAbsoluteUrl };
