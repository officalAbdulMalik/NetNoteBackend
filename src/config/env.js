const dotenv = require('dotenv');

dotenv.config();

module.exports = {
    port: process.env.PORT || 3000,
    mongodbUri: process.env.MONGODB_URI,
    jwtSecret: process.env.JWT_SECRET,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    webUrl: process.env.WEB_URL,
    nodeEnv: process.env.NODE_ENV || 'development',
    aiApiKey: process.env.AIAPI_KEY || process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY,
    googleClientId: process.env.GOOGLE_CLIENT_ID,
    appleClientId: process.env.APPLE_CLIENT_ID,
    passwordResetExpiresMin: parseInt(process.env.PASSWORD_RESET_EXPIRES_MIN || '30', 10),
    maxAvatarBytes: parseInt(process.env.MAX_AVATAR_BYTES || '2097152', 10),
    resendApiKey: process.env.RESEND_API_KEY,
    emailFrom: process.env.EMAIL_FROM || 'NestNote <onboarding@resend.dev>',
    appName: process.env.APP_NAME || 'NestNote'
};
