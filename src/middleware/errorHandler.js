const env = require('../config/env');

const errorHandler = (err, req, res, next) => {
    if (env.nodeEnv === 'development') {
        console.error(err);
    }

    res.status(err.status || 500).json({
        success: false,
        error: err.message || 'Internal server error',
        code: err.code || 'INTERNAL_ERROR',
        ...(env.nodeEnv === 'development' && { stack: err.stack })
    });
};

module.exports = errorHandler;
