const express = require('express');
const dashboardController = require('../controllers/dashboard.controller');
const { protect } = require('../middleware/auth');
const { requireChildAccess } = require('../middleware/childAccess');

const router = express.Router();

router.use(protect);

router.get(
    '/:childId/summary',
    requireChildAccess(['admin', 'contributor', 'viewer']),
    dashboardController.getSummary
);

module.exports = router;
