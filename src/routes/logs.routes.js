const express = require('express');
const { body, query } = require('express-validator');
const logsController = require('../controllers/logs.controller');
const { protect } = require('../middleware/auth');
const { requireChildAccess } = require('../middleware/childAccess');
const validate = require('../middleware/validate');

const router = express.Router();

// All log routes require authentication
router.use(protect);

/**
 * @route   POST /api/logs
 * @desc    Create a new activity log
 * @access  Private (Caregiver access to child)
 */
router.post(
    '/create',
    requireChildAccess(['admin', 'contributor']),
    [
        body('childId').notEmpty().withMessage('childId is required'),
        body('category').customSanitizer(v => v?.toLowerCase()).isIn([
            'feeding', 'sleep', 'diaper', 'meds', 'symptom',
            'milestone', 'growth', 'hygiene', 'bottle', 'pump', 'walk', 'playtime',
        ]).withMessage('Invalid category'),
        body('details').isObject().withMessage('details must be an object'),
        body('loggedAt').optional().isISO8601().withMessage('Invalid date format')
    ],
    validate,
    logsController.createLog
);

/**
 * @route   GET /api/logs
 * @desc    Get activity logs for a child
 * @access  Private (Caregiver access to child)
 */
router.get(
    '/get',
    requireChildAccess(['admin', 'contributor', 'viewer']),
    [
        query('childId').notEmpty().withMessage('childId is required'),
        query('category').optional().customSanitizer(v => v?.toLowerCase()).isIn([
            'feeding', 'sleep', 'diaper', 'meds', 'symptom',
            'milestone', 'growth', 'hygiene', 'bottle', 'pump', 'walk', 'playtime',
        ]).withMessage('Invalid category')
    ],
    validate,
    logsController.getLogs
);

/**
 * @route   GET /api/logs/:id
 * @desc    Get a specific log entry
 * @access  Private
 */
router.get('/get:id', logsController.getLogById);

/**
 * @route   PUT /api/logs/:id
 * @desc    Update a log entry
 * @access  Private
 */
router.put(
    '/update:id',
    [
        body('details').optional().isObject().withMessage('details must be an object'),
        body('notes').optional().trim()
    ],
    validate,
    logsController.updateLog
);

/**
 * @route   DELETE /api/logs/:id
 * @desc    Delete a log entry
 * @access  Private
 */
router.delete('/delete:id', logsController.deleteLog);

module.exports = router;
