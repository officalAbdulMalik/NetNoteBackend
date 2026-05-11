const express = require('express');
const { query } = require('express-validator');
const healthInsightController = require('../controllers/healthInsight.controller');
const { protect } = require('../middleware/auth');
const { requireChildAccess } = require('../middleware/childAccess');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get(
    '/latest',
    requireChildAccess(['admin', 'contributor', 'viewer']),
    [
        query('childId').notEmpty().withMessage('childId is required')
    ],
    validate,
    healthInsightController.getLatestInsight
);

router.get(
    '/history',
    requireChildAccess(['admin', 'contributor', 'viewer']),
    [
        query('childId').notEmpty().withMessage('childId is required')
    ],
    validate,
    healthInsightController.getInsightHistory
);

module.exports = router;
