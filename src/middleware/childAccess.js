const FamilyMember = require('../models/FamilyMember');

const requireChildAccess = (roles = ['admin', 'contributor', 'viewer']) => {
    return async (req, res, next) => {
        const childId = req.params.childId || req.body.childId || req.query.childId;

        if (!childId) {
            return res.status(400).json({
                success: false,
                error: 'childId is required',
                code: 'CHILD_ID_REQUIRED'
            });
        }

        // const mongoose = require('mongoose');
        // if (!mongoose.Types.ObjectId.isValid(childId)) {
        //     return res.status(400).json({
        //         success: false,
        //         error: 'Invalid childId format',
        //         code: 'INVALID_ID_FORMAT'
        //     });
        // }

        try {
            const member = await FamilyMember.findOne({
                childId,
                userId: req.user._id,
                isActive: true
            });

            if (!member || !roles.includes(member.role)) {
                return res.status(403).json({
                    success: false,
                    error: 'Access denied',
                    code: 'FORBIDDEN'
                });
            }

            req.childRole = member.role;
            next();
        } catch (error) {
            next(error);
        }
    };
};

const requireAdmin = requireChildAccess(['admin']);

module.exports = {
    requireChildAccess,
    requireAdmin
};
