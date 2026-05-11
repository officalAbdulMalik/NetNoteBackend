const dotenv = require('dotenv');

dotenv.config();

module.exports = {
    port: process.env.PORT || 3000,
    mongodbUri: process.env.MONGODB_URI,
    jwtSecret: process.env.JWT_SECRET,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    webUrl: process.env.WEB_URL,
    nodeEnv: process.env.NODE_ENV || 'development',
    aiApiKey: process.env.AIAPI_KEY
};
