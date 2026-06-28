const express = require('express');
const { body } = require('express-validator');
const invitesController = require('../controllers/invites.controller');
const { protect } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/childAccess');
const validate = require('../middleware/validate');

const router = express.Router();

// ---------------------------------------------------------------------------
// Literal/specific paths MUST be declared before the "/:childId" param routes,
// otherwise Express matches e.g. POST /accept as POST /:childId (childId="accept").
// ---------------------------------------------------------------------------

// Invitee actions (the person who received the invite)
router.post('/accept', protect, [
    body('token').notEmpty().withMessage('Token is required')
], validate, invitesController.acceptInvite);

router.post('/reject', protect, [
    body('token').notEmpty().withMessage('Token is required')
], validate, invitesController.rejectInvite);

// Invites addressed to the logged-in user (accept/reject inbox)
router.get('/me/received', protect, invitesController.getReceivedInvites);

// Public preview of an invite by token (no auth — used on the invite landing screen)
router.get('/preview/:token', invitesController.previewInvite);

// ---------------------------------------------------------------------------
// Admin actions scoped to a child
// ---------------------------------------------------------------------------

// Create (send) an invite
router.post('/:childId', protect, requireAdmin, [
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('role').isIn(['admin', 'contributor', 'viewer']).withMessage('Invalid role')
], validate, invitesController.sendInvite);

// List invites for a child (?status=pending|accepted|rejected|cancelled|expired|all)
router.get('/:childId', protect, requireAdmin, invitesController.getPendingInvites);

// Update a pending invite's role
router.patch('/:childId/invites/:inviteId', protect, requireAdmin, [
    body('role').isIn(['admin', 'contributor', 'viewer']).withMessage('Invalid role')
], validate, invitesController.updateInvite);

// Resend a pending/expired invite (new token + extended expiry + re-email)
router.post('/:childId/invites/:inviteId/resend', protect, requireAdmin, invitesController.resendInvite);

// Cancel (delete) a pending invite
router.delete('/:childId/invites/:inviteId', protect, requireAdmin, invitesController.cancelInvite);

module.exports = router;
