const Log = require('../models/Log');
const notificationService = require('./notification.service');

/**
 * Create a new log entry
 * @param {Object} logData - The log data to create
 * @returns {Promise<Object>} The created log
 */
const createLog = async (logData) => {
    const log = new Log({
        ...logData,
        loggedAt: logData.loggedAt || Date.now()
    });
    const saved = await log.save();

    // Notify the other caregivers that activity was logged for this child.
    try {
        await notificationService.notifyCaregivers({
            childId: saved.childId,
            actorUserId: logData.createdBy,
            category: 'caregiverActivity',
            settingPath: 'caregiverActivity.logEntry',
            content: ({ actorName, childName }) => {
                const label = saved.category
                    ? saved.category.charAt(0).toUpperCase() + saved.category.slice(1)
                    : 'Activity';
                return {
                title: `${label} logged for ${childName}`,
                subtitle: `${actorName} added a new ${saved.category || 'activity'} entry.`,
                actions: [
                    {
                        label: 'View logs',
                        actionType: 'view_logs',
                        payload: { childId: String(saved.childId) }
                    }
                ],
                data: {
                    type: 'log',
                    childId: String(saved.childId),
                    logId: String(saved._id),
                    category: saved.category
                }
                };
            }
        });
    } catch (err) {
        console.error('Failed to notify caregivers of new log:', err?.message || err);
    }

    return saved;
};

/**
 * Get logs with filters
 * @param {Object} filters - Search filters (childId, category, etc.)
 * @param {Object} options - Pagination and sorting options
 * @returns {Promise<Array>} List of logs
 */
const getLogs = async (filters = {}, options = { limit: 50, skip: 0 }) => {
    return await Log.find(filters)
        .sort({ loggedAt: -1 })
        .limit(options.limit)
        .skip(options.skip);
};

/**
 * Get a specific log by ID
 * @param {string} logId - The ID of the log
 * @returns {Promise<Object>} The log entry
 */
const getLogById = async (logId) => {
    return await Log.findById(logId);
};

/**
 * Update an existing log
 * @param {string} logId - The ID of the log to update
 * @param {Object} updateData - The data to update
 * @returns {Promise<Object>} The updated log
 */
const updateLog = async (logId, updateData) => {
    return await Log.findByIdAndUpdate(
        logId,
        { ...updateData, updatedAt: Date.now() },
        { new: true, runValidators: true }
    );
};

/**
 * Delete a log
 * @param {string} logId - The ID of the log to delete
 * @returns {Promise<Object>} The deleted log
 */
const deleteLog = async (logId) => {
    return await Log.findByIdAndDelete(logId);
};

module.exports = {
    createLog,
    getLogs,
    getLogById,
    updateLog,
    deleteLog
};
