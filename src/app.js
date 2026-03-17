const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const env = require('./config/env');
const errorHandler = require('./middleware/errorHandler');

const authRoutes = require('./routes/auth.routes');
const childrenRoutes = require('./routes/children.routes');
const invitesRoutes = require('./routes/invites.routes');

const app = express();

// Security Headers
app.use(helmet());

// CORS Configuration
app.use(cors({
    origin: [env.webUrl, 'capacitor://localhost'],
    credentials: true
}));

// Rate Limiting
const globalLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: {
        success: false,
        error: 'Too many requests, please try again later',
        code: 'TOO_MANY_REQUESTS'
    }
});
app.use(globalLimiter);

// Logging
if (env.nodeEnv === 'development') {
    app.use(morgan('dev'));
}

// Body Parser
app.use(express.json({ limit: '10mb' }));

// Health Check
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', version: '1.0.0' });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/children', childrenRoutes);
app.use('/api/invites', invitesRoutes);

// 404 Handler
app.use((req, res) => {
    res.status(404).json({
        success: false,
        error: 'Resource not found',
        code: 'NOT_FOUND'
    });
});

// Global Error Handler
app.use(errorHandler);

module.exports = app;
