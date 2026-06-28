const multer = require('multer');
const env = require('../config/env');

// Store in memory; the avatar is persisted as a base64 data URI on the user
// document so it survives Vercel's ephemeral/read-only filesystem.
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
        return cb(null, true);
    }
    const error = new Error('Only image files are allowed');
    error.status = 400;
    error.code = 'INVALID_FILE_TYPE';
    cb(error);
};

const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: env.maxAvatarBytes }
});

// Wraps a single-file upload so multer errors surface as clean 400s.
const singleImage = (field) => (req, res, next) => {
    upload.single(field)(req, res, (err) => {
        if (err) {
            err.status = err.status || 400;
            err.code = err.code || 'UPLOAD_ERROR';
        }
        next(err);
    });
};

module.exports = upload;
module.exports.singleImage = singleImage;
