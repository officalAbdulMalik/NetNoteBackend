const Log = require('../models/Log');

/**
 * Get date range based on time filter
 * @param {string} timeFilter - Today, This Week, Last Week, This Month, Last Month
 * @returns {Object} { startDate, endDate }
 */
const getDateRange = (timeFilter) => {
    const now = new Date();
    let startDate = new Date(now);
    startDate.setHours(0, 0, 0, 0);
    let endDate = new Date(now);
    endDate.setHours(23, 59, 59, 999);

    switch (timeFilter) {
        case 'Today':
            // Already set
            break;
        case 'This Week': {
            const day = now.getDay();
            const diff = now.getDate() - day + (day === 0 ? -6 : 1); // Adjust for Monday start
            startDate.setDate(diff);
            break;
        }
        case 'Last Week': {
            const day = now.getDay();
            const diff = now.getDate() - day + (day === 0 ? -6 : 1) - 7;
            startDate.setDate(diff);
            endDate = new Date(startDate);
            endDate.setDate(startDate.getDate() + 6);
            endDate.setHours(23, 59, 59, 999);
            break;
        }
        case 'This Month':
            startDate.setDate(1);
            break;
        case 'Last Month':
            startDate.setMonth(now.getMonth() - 1);
            startDate.setDate(1);
            endDate = new Date(startDate);
            endDate.setMonth(startDate.getMonth() + 1);
            endDate.setDate(0);
            endDate.setHours(23, 59, 59, 999);
            break;
    }

    return { startDate, endDate };
};

/**
 * Get statistics for a specific category and time filter
 * @param {string} childId 
 * @param {string} category - Feeding, Sleep, Diaper, Growth
 * @param {string} timeFilter 
 */
const getStatistics = async (childId, category, timeFilter) => {
    const { startDate, endDate } = getDateRange(timeFilter);
    const cat = category.toLowerCase();

    const logs = await Log.find({
        childId,
        category: cat,
        loggedAt: { $gte: startDate, $lte: endDate }
    }).sort({ loggedAt: 1 });

    // Aggregate by day
    const aggregated = {};
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    logs.forEach(log => {
        const date = new Date(log.loggedAt);
        const dayLabel = timeFilter.includes('Month') 
            ? `${date.getMonth() + 1}/${date.getDate()}`
            : days[date.getDay()];
            
        if (!aggregated[dayLabel]) {
            aggregated[dayLabel] = { count: 0, totalAmount: 0, totalDuration: 0, wet: 0, dirty: 0, both: 0, weight: 0, height: 0 };
        }

        aggregated[dayLabel].count += 1;
        
        if (cat === 'feeding') {
            aggregated[dayLabel].totalAmount += (log.details.amount || 0);
        } else if (cat === 'sleep' && log.details.startTime && log.details.endTime) {
            const duration = (new Date(log.details.endTime) - new Date(log.details.startTime)) / (1000 * 60 * 60);
            aggregated[dayLabel].totalDuration += duration;
        } else if (cat === 'diaper') {
            const type = log.details.diaperType?.toLowerCase();
            if (type === 'wet') aggregated[dayLabel].wet += 1;
            else if (type === 'dirty') aggregated[dayLabel].dirty += 1;
            else if (type === 'both') aggregated[dayLabel].both += 1;
        } else if (cat === 'growth') {
            aggregated[dayLabel].weight = log.details.weight || aggregated[dayLabel].weight;
            aggregated[dayLabel].height = log.details.height || aggregated[dayLabel].height;
        }
    });

    return Object.keys(aggregated).map(day => ({
        label: day,
        ...aggregated[day]
    }));
};

/**
 * Get a quick summary of key metrics
 * @param {string} childId 
 */
const getSummary = async (childId) => {
    const now = new Date();
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);

    const sevenDaysAgo = new Date(now);
    sevenDaysAgo.setDate(now.getDate() - 7);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    // 1. Avg Sleep (last 7 days)
    const sleepLogs = await Log.find({
        childId,
        category: 'sleep',
        loggedAt: { $gte: sevenDaysAgo }
    });
    let totalSleepHours = 0;
    sleepLogs.forEach(log => {
        if (log.details.startTime && log.details.endTime) {
            totalSleepHours += (new Date(log.details.endTime) - new Date(log.details.startTime)) / (1000 * 60 * 60);
        }
    });
    const avgSleep = (totalSleepHours / 7).toFixed(1);

    // 2. Feedings (today)
    const feedingsToday = await Log.countDocuments({
        childId,
        category: 'feeding',
        loggedAt: { $gte: todayStart }
    });

    // 3. Weight (latest)
    const growthLogs = await Log.find({
        childId,
        category: 'growth'
    }).sort({ loggedAt: -1 }).limit(2);
    
    const currentWeight = growthLogs[0]?.details.weight || 0;
    const prevWeight = growthLogs[1]?.details.weight || 0;
    const weightDiff = (currentWeight - prevWeight).toFixed(1);

    // 4. Diapers (today)
    const diapersToday = await Log.countDocuments({
        childId,
        category: 'diaper',
        loggedAt: { $gte: todayStart }
    });

    return {
        avgSleep: `${avgSleep}h`,
        feedingsToday: `${feedingsToday}`,
        currentWeight: `${currentWeight}kg`,
        weightDiff: weightDiff >= 0 ? `+${weightDiff}kg this week` : `${weightDiff}kg this week`,
        diapersToday: `${diapersToday}`
    };
};

module.exports = {
    getStatistics,
    getSummary
};
