const logService = require('../services/log.service');

const createLog = async (req, res, next) => {
    try {
        const { childId, category, details, notes, loggedAt } = req.body;

        if (!childId || !category) {
            return res.status(400).json({
                success: false,
                error: 'childId and category are required',
                code: 'MISSING_FIELDS'
            });
        }

        const log = await logService.createLog({
            childId,
            category,
            details,
            notes,
            loggedAt,
            createdBy: req.user._id
        });

        res.status(201).json({
            success: true,
            data: log
        });
    } catch (error) {
        next(error);
    }
};

const getLogs = async (req, res, next) => {
    try {
        const { childId, category, limit, skip } = req.query;

        if (!childId) {
            return res.status(400).json({
                success: false,
                error: 'childId is required',
                code: 'CHILD_ID_REQUIRED'
            });
        }

        const filters = { childId };
        if (category) filters.category = category;

        const options = {
            limit: parseInt(limit) || 50,
            skip: parseInt(skip) || 0
        };

        const logs = await logService.getLogs(filters, options);

        res.status(200).json({
            success: true,
            data: logs
        });
    } catch (error) {
        next(error);
    }
};

const getLogById = async (req, res, next) => {
    try {
        const log = await logService.getLogById(req.params.id);

        if (!log) {
            return res.status(404).json({
                success: false,
                error: 'Log not found',
                code: 'NOT_FOUND'
            });
        }

        res.status(200).json({
            success: true,
            data: log
        });
    } catch (error) {
        next(error);
    }
};

const updateLog = async (req, res, next) => {
    try {
        const log = await logService.updateLog(req.params.id, req.body);

        if (!log) {
            return res.status(404).json({
                success: false,
                error: 'Log not found',
                code: 'NOT_FOUND'
            });
        }

        res.status(200).json({
            success: true,
            data: log
        });
    } catch (error) {
        next(error);
    }
};

const deleteLog = async (req, res, next) => {
    try {
        const log = await logService.deleteLog(req.params.id);

        if (!log) {
            return res.status(404).json({
                success: false,
                error: 'Log not found',
                code: 'NOT_FOUND'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Log deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createLog,
    getLogs,
    getLogById,
    updateLog,
    deleteLog
};
