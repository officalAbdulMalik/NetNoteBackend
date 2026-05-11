const Log = require('../models/Log');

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
    return await log.save();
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
