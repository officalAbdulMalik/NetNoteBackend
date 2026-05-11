const express = require('express');
const statisticsController = require('../controllers/statistics.controller');
const { protect } = require('../middleware/auth');
const { requireChildAccess } = require('../middleware/childAccess');

const router = express.Router();

router.use(protect);

router.get(
    '/:childId',
    requireChildAccess(['admin', 'contributor', 'viewer']),
    statisticsController.getStatistics
);

module.exports = router;
