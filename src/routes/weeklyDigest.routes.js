const express = require('express');
const { query, body } = require('express-validator');
const weeklyDigestController = require('../controllers/weeklyDigest.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get(
    '/',
    [
        query('childId').notEmpty().withMessage('childId is required')
    ],
    validate,
    weeklyDigestController.getLatestDigest
);

router.post(
    '/generate',
    [
        body('childId').notEmpty().withMessage('childId is required')
    ],
    validate,
    weeklyDigestController.generateDigest
);

module.exports = router;
