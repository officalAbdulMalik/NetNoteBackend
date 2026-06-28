const express = require('express');
const { body, query } = require('express-validator');
const appointmentController = require('../controllers/appointment.controller');
const { protect } = require('../middleware/auth');
const { requireChildAccess } = require('../middleware/childAccess');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.post(
    '/',
    requireChildAccess(['admin', 'contributor']),
    [
        body('childId').notEmpty().withMessage('childId is required'),
        body('dateTime').isISO8601().withMessage('Valid dateTime is required'),
        body('title').notEmpty().trim().withMessage('Title is required')
    ],
    validate,
    appointmentController.createAppointment
);

router.get(
    '/',
    requireChildAccess(['admin', 'contributor', 'viewer']),
    [
        query('childId').notEmpty().withMessage('childId is required'),
        query('dateTime').optional().isISO8601().withMessage('Valid dateTime is required if provided')
    ],
    validate,
    appointmentController.getAppointments
);

router.get('/:id', appointmentController.getAppointmentById);

router.put(
    '/:id',
    [
        body('title').optional().trim().notEmpty().withMessage('Title cannot be empty')
    ],
    validate,
    appointmentController.updateAppointment
);

router.delete('/:id', appointmentController.deleteAppointment);

// Start / end visit mode
router.post('/:id/start-visit', appointmentController.startVisit);
router.post('/:id/end-visit', appointmentController.endVisit);

module.exports = router;
