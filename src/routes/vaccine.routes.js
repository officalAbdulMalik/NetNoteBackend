const express = require('express');
const { body } = require('express-validator');
const vaccineController = require('../controllers/vaccine.controller');
const { protect } = require('../middleware/auth');
const { requireChildAccess, requireAdmin } = require('../middleware/childAccess');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get(
    '/:childId',
    requireChildAccess(['admin', 'contributor', 'viewer']),
    vaccineController.getVaccines
);

router.post(
    '/:childId/confirm-history',
    requireAdmin,
    [
        body('givenIds').isArray().withMessage('givenIds must be an array'),
        body('notGivenIds').isArray().withMessage('notGivenIds must be an array')
    ],
    validate,
    vaccineController.confirmHistory
);

router.patch(
    '/:childId/:vaccineId',
    requireAdmin,
    validate,
    vaccineController.updateVaccine
);

module.exports = router;
