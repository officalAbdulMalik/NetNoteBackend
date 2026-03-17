const express = require('express');
const { body } = require('express-validator');
const invitesController = require('../controllers/invites.controller');
const { protect } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/childAccess');
const validate = require('../middleware/validate');

const router = express.Router();

router.post('/:childId', protect, requireAdmin, [
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('role').isIn(['admin', 'contributor', 'viewer']).withMessage('Invalid role')
], validate, invitesController.sendInvite);

router.get('/:childId', protect, requireAdmin, invitesController.getPendingInvites);

router.delete('/:childId/invites/:inviteId', protect, requireAdmin, invitesController.cancelInvite);

router.get('/preview/:token', invitesController.previewInvite);

router.post('/accept', protect, [
    body('token').notEmpty().withMessage('Token is required')
], validate, invitesController.acceptInvite);

module.exports = router;
