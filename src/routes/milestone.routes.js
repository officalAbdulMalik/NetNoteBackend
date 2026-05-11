const express = require('express');
const { body, query } = require('express-validator');
const milestoneController = require('../controllers/milestone.controller');
const { protect } = require('../middleware/auth');
const { requireChildAccess } = require('../middleware/childAccess');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/library', milestoneController.getAllMilestones);

router.get(
    '/:childId',
    requireChildAccess(['admin', 'contributor', 'viewer']),
    milestoneController.getChildMilestones
);

router.get(
    '/:childId/progress',
    requireChildAccess(['admin', 'contributor', 'viewer']),
    [
        query('months').isInt({ min: 0 }).withMessage('months must be a positive integer')
    ],
    validate,
    milestoneController.getProgress
);

router.put(
    '/:childId/:milestoneId',
    requireChildAccess(['admin', 'contributor']),
    [
        body('status').isIn(['not_started', 'in_progress', 'completed']).withMessage('Invalid status')
    ],
    validate,
    milestoneController.updateMilestone
);

module.exports = router;
