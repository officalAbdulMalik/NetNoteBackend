const express = require('express');
const { body } = require('express-validator');
const profileController = require('../controllers/profile.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/summary', profileController.getProfileSummary);

router.patch('/active-child', [
    body('childId').notEmpty().withMessage('childId is required')
], validate, profileController.setActiveChild);

module.exports = router;
