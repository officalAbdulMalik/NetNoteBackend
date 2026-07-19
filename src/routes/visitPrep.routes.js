const express = require('express');
const { body, query } = require('express-validator');
const visitPrepController = require('../controllers/visitPrep.controller');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get(
    '/',
    [
        query('appointmentId').notEmpty().withMessage('appointmentId is required')
    ],
    validate,
    visitPrepController.getVisitPrep
);

router.get(
    '/:appointmentId',
    visitPrepController.getVisitPrepDetail
);

router.put(
    '/:appointmentId',
    validate,
    visitPrepController.updateVisitPrep
);

router.post(
    '/:appointmentId/questions',
    [
        body('text').notEmpty().withMessage('Question text is required')
    ],
    validate,
    visitPrepController.addQuestion
);

router.patch(
    '/:appointmentId/questions/:questionId',
    [
        body('isChecked').isBoolean().withMessage('isChecked must be a boolean')
    ],
    validate,
    visitPrepController.toggleQuestion
);

module.exports = router;
