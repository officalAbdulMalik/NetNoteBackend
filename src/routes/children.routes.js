const express = require('express');
const { body } = require('express-validator');
const childrenController = require('../controllers/children.controller');
const { protect } = require('../middleware/auth');
const { requireChildAccess, requireAdmin } = require('../middleware/childAccess');
const { singleImage } = require('../middleware/upload');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

// Accepts either application/json or multipart/form-data with an optional
// "photo" image file. singleImage runs first so multer parses the text fields
// into req.body before the validators read them.
router.post('/create', singleImage('photo'), [
    body('name').notEmpty().trim().withMessage('Name is required'),
    body('dateOfBirth').isISO8601().withMessage('Please provide a valid date of birth'),
    body('gender'),
    body('scheduleRegion')
], childrenController.createChild);

// Upload / replace a child's profile picture (multipart field: "photo").
router.post('/:childId/photo', requireAdmin, singleImage('photo'), childrenController.updateChildPhoto);

router.get('/get', childrenController.getMyChildren);

router.get('/get:childId', requireChildAccess(['admin', 'contributor', 'viewer']), childrenController.getChildById);

router.patch('/:childId', requireAdmin, [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty')
], validate, childrenController.updateChild);

router.get('/:childId/members', requireChildAccess(['admin', 'contributor', 'viewer']), childrenController.getFamilyMembers);

router.patch('/:childId/members/:userId', requireAdmin, [
    body('role').isIn(['admin', 'contributor', 'viewer']).withMessage('Invalid role')
], validate, childrenController.updateMemberRole);

router.delete('/:childId/members/:userId', requireAdmin, childrenController.removeMember);

// Self-removal: any active member can leave a child's care team
router.delete('/:childId/leave', requireChildAccess(['admin', 'contributor', 'viewer']), childrenController.leaveChild);

// Vaccines
router.get('/:childId/vaccines', requireChildAccess(['admin', 'contributor', 'viewer']), childrenController.getVaccines);

router.post('/:childId/vaccines/confirm-history', requireAdmin, [
    body('givenIds').isArray().withMessage('givenIds must be an array'),
    body('notGivenIds').isArray().withMessage('notGivenIds must be an array')
], validate, childrenController.confirmVaccineHistory);

router.patch('/:childId/vaccines/:vaccineId', requireAdmin, childrenController.updateVaccine);

module.exports = router;
