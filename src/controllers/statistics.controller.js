const statisticsService = require('../services/statistics.service');

const getStatistics = async (req, res, next) => {
    try {
        const { childId } = req.params;
        const { category, timeFilter, tzOffset } = req.query;

        if (!childId) {
            return res.status(400).json({ success: false, error: 'childId is required' });
        }

        // tzOffset = minutes east of UTC from the client (-new Date().getTimezoneOffset()).
        // Optional; falls back to server time when absent.
        const offset = tzOffset !== undefined ? Number(tzOffset) : undefined;
        const filter = timeFilter || 'This Week';

        // No category (or category=all) => return every category's stats, keyed by category.
        const wantsAll = !category || String(category).toLowerCase() === 'all';
        console.log('[stats] request', { childId, category, timeFilter, tzOffset: offset, wantsAll });

        // `statistics` is ALWAYS an array of { category, days } so the client can
        // iterate dynamically without hard-coding category names. A single-category
        // request returns a one-element array; "all" returns one entry per category
        // present in the data.
        let statistics;
        if (wantsAll) {
            statistics = await statisticsService.getAllStatistics(childId, filter, offset);
        } else {
            const cat = String(category).toLowerCase();
            const days = await statisticsService.getStatistics(childId, category, filter, offset);
            statistics = [{ category: cat, days }];
        }

        const summary = await statisticsService.getSummary(childId, offset);

        res.status(200).json({
            success: true,
            data: {
                statistics,
                summary
            }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getStatistics
};
