const express = require('express');
const aiHealthScreenController = require('../controllers/aiHealthScreen.controller');
const { protect } = require('../middleware/auth');
const { requireChildAccess } = require('../middleware/childAccess');

const router = express.Router();

router.use(protect);

router.get(
    '/:childId',
    requireChildAccess(['admin', 'contributor', 'viewer']),
    aiHealthScreenController.getHealthInsightsScreen
);

module.exports = router;
