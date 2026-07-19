const path = require('path');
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
const logsRoutes = require('./routes/logs.routes');
const appointmentRoutes = require('./routes/appointment.routes');
const notificationRoutes = require('./routes/notification.routes');
const healthInsightRoutes = require('./routes/healthInsight.routes');
const visitPrepRoutes = require('./routes/visitPrep.routes');
const weeklyDigestRoutes = require('./routes/weeklyDigest.routes');
const vaccineRoutes = require('./routes/vaccine.routes');
const milestoneRoutes = require('./routes/milestone.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const statisticsRoutes = require('./routes/statistics.routes');
const profileRoutes = require('./routes/profile.routes');
const aiHealthScreenRoutes = require('./routes/aiHealthScreen.routes');

const app = express();

// Trust proxy to resolve rate-limiting issues when behind ngrok or load balancer
app.set('trust proxy', 1);

// Security Headers
app.use(helmet());

// Static landing page (mounted before rate limiting so page assets don't
// consume the API request budget). On Vercel these files are also served
// directly from /public by the platform.
app.use(express.static(path.join(__dirname, '..', 'public')));

// Uploaded images (avatars, child photos) — persisted on the VPS's local
// disk. See src/utils/fileStorage.js.
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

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

if (env.nodeEnv === 'development') {
    app.use((req, res, next) => {
        const originalJson = res.json.bind(res);

        res.json = (body) => {
            console.log('[response] sending JSON', {
                method: req.method,
                url: req.originalUrl,
                statusCode: res.statusCode
            });
            console.log(JSON.stringify(body, null, 2));
            return originalJson(body);
        };

        next();
    });
}

// Health Check
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', version: '1.0.0' });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/children', childrenRoutes);
app.use('/api/invites', invitesRoutes);
app.use('/api/logs', logsRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/insights', healthInsightRoutes);
app.use('/api/visit-prep', visitPrepRoutes);
app.use('/api/weekly-digest', weeklyDigestRoutes);
app.use('/api/vaccines', vaccineRoutes);
app.use('/api/milestones', milestoneRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/statistics', statisticsRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/ai-health-insights', aiHealthScreenRoutes);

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
