const { validationResult } = require('express-validator');

const validate = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(422).json({
            success: false,
            errors: errors.array(),
            error: 'Validation failed',
            code: 'VALIDATION_ERROR'
        });
    }
    next();
};

module.exports = validate;
