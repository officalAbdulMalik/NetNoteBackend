const Log = require('../models/Log');

// Minutes east of UTC for the machine running this code.
// On Vercel serverless this is 0 (UTC). getTimezoneOffset() returns the
// inverse sign (UTC+5 => -300), so we negate it.
const SERVER_OFFSET_MIN = -new Date().getTimezoneOffset();

/**
 * Resolve the timezone offset to use for all day math.
 * @param {number|undefined} tzOffset - minutes east of UTC (e.g. UTC+5 => 300).
 *   The client can send `-new Date().getTimezoneOffset()`. Falls back to the
 *   server's own offset so existing (UTC) behaviour is unchanged.
 */
const resolveOffset = (tzOffset) =>
    Number.isFinite(tzOffset) ? Number(tzOffset) : SERVER_OFFSET_MIN;

// Shift a real instant so its UTC fields read as the user's wall clock.
const toLocal = (date, offMin) => new Date(date.getTime() + offMin * 60000);
// Convert a wall-clock date back to the real UTC instant for querying.
const fromLocal = (date, offMin) => new Date(date.getTime() - offMin * 60000);

/**
 * Get date range based on time filter, honouring a timezone offset.
 * @param {string} timeFilter - Today, This Week, Last Week, This Month, Last Month
 * @param {number} [tzOffset] - minutes east of UTC
 * @returns {Object} { startDate, endDate, offMin }
 */
const getDateRange = (timeFilter, tzOffset) => {
    const offMin = resolveOffset(tzOffset);
    const nowLocal = toLocal(new Date(), offMin);

    let startLocal = new Date(nowLocal);
    startLocal.setUTCHours(0, 0, 0, 0);
    let endLocal = new Date(nowLocal);
    endLocal.setUTCHours(23, 59, 59, 999);

    switch (timeFilter) {
        case 'Today':
            break;
        case 'This Week': {
            const day = nowLocal.getUTCDay();
            const diff = nowLocal.getUTCDate() - day + (day === 0 ? -6 : 1); // Monday start
            startLocal.setUTCDate(diff);
            break;
        }
        case 'Last Week': {
            const day = nowLocal.getUTCDay();
            const diff = nowLocal.getUTCDate() - day + (day === 0 ? -6 : 1) - 7;
            startLocal.setUTCDate(diff);
            endLocal = new Date(startLocal);
            endLocal.setUTCDate(startLocal.getUTCDate() + 6);
            endLocal.setUTCHours(23, 59, 59, 999);
            break;
        }
        case 'This Month':
            startLocal.setUTCDate(1);
            break;
        case 'Last Month':
            startLocal.setUTCMonth(nowLocal.getUTCMonth() - 1);
            startLocal.setUTCDate(1);
            endLocal = new Date(startLocal);
            endLocal.setUTCMonth(startLocal.getUTCMonth() + 1);
            endLocal.setUTCDate(0);
            endLocal.setUTCHours(23, 59, 59, 999);
            break;
    }

    return {
        startDate: fromLocal(startLocal, offMin),
        endDate: fromLocal(endLocal, offMin),
        offMin
    };
};

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const emptyBucket = () => ({
    count: 0, totalAmount: 0, totalDuration: 0,
    wet: 0, dirty: 0, both: 0, weight: 0, height: 0
});

// Label for a log's local day, plus a sortable key.
const labelFor = (localDate, timeFilter) => {
    if (timeFilter.includes('Month')) {
        return `${localDate.getUTCMonth() + 1}/${localDate.getUTCDate()}`;
    }
    return WEEK_DAYS[localDate.getUTCDay()];
};

/**
 * Build an ordered, zero-filled set of day buckets across the range so charts
 * always get every day (Mon..Sun for weeks, each date for months).
 */
const buildOrderedDays = (startDate, endDate, offMin, timeFilter) => {
    const buckets = {};
    const order = [];
    const cursor = toLocal(startDate, offMin);
    cursor.setUTCHours(0, 0, 0, 0);
    const endLocal = toLocal(endDate, offMin);

    while (cursor <= endLocal) {
        const label = labelFor(cursor, timeFilter);
        if (!buckets[label]) {
            buckets[label] = emptyBucket();
            order.push(label);
        }
        cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    return { buckets, order };
};

/**
 * Fold a single log into its day bucket, applying category-specific metrics.
 * Every category always increments `count`.
 */
const aggregateLog = (bucket, cat, details = {}) => {
    bucket.count += 1;

    if (cat === 'feeding' || cat === 'bottle') {
        bucket.totalAmount += (details.amount || 0);
    } else if (cat === 'pump') {
        bucket.totalAmount += (details.totalAmount
            || ((details.leftAmount || 0) + (details.rightAmount || 0)));
    } else if (cat === 'sleep') {
        if (details.startTime && details.endTime) {
            const duration = (new Date(details.endTime) - new Date(details.startTime)) / (1000 * 60 * 60);
            if (duration > 0) bucket.totalDuration += duration;
        }
    } else if (cat === 'diaper') {
        const type = details.diaperType?.toLowerCase();
        if (type === 'wet') bucket.wet += 1;
        else if (type === 'dirty') bucket.dirty += 1;
        else if (type === 'both') bucket.both += 1;
    } else if (cat === 'growth') {
        bucket.weight = details.weight || bucket.weight;
        bucket.height = details.height || bucket.height;
    }
};

/**
 * Get statistics for a specific category and time filter
 * @param {string} childId
 * @param {string} category - Feeding, Sleep, Diaper, Growth, ...
 * @param {string} timeFilter
 * @param {number} [tzOffset] - minutes east of UTC
 */
const getStatistics = async (childId, category, timeFilter, tzOffset) => {
    const { startDate, endDate, offMin } = getDateRange(timeFilter, tzOffset);
    const cat = category.toLowerCase();

    console.log('[stats] getStatistics', {
        childId, category: cat, timeFilter, offMin,
        startDate: startDate.toISOString(), endDate: endDate.toISOString()
    });

    const logs = await Log.find({
        childId,
        category: cat,
        loggedAt: { $gte: startDate, $lte: endDate }
    }).sort({ loggedAt: 1 });

    console.log(`[stats] found ${logs.length} '${cat}' logs in range`);

    const { buckets, order } = buildOrderedDays(startDate, endDate, offMin, timeFilter);

    logs.forEach(log => {
        const localDate = toLocal(new Date(log.loggedAt), offMin);
        const label = labelFor(localDate, timeFilter);
        if (!buckets[label]) {
            buckets[label] = emptyBucket();
            order.push(label);
        }
        aggregateLog(buckets[label], cat, log.details || {});
    });

    const result = order.map(label => ({ label, ...buckets[label] }));
    console.log('[stats] statistics result', JSON.stringify(result));
    return result;
};

/**
 * Get statistics for ALL categories at once for a time filter.
 * Categories are derived dynamically from the child's logs in range, so any
 * category an admin adds shows up automatically with no code change.
 * Uses a single query and groups in memory.
 * @param {string} childId
 * @param {string} timeFilter
 * @param {number} [tzOffset] - minutes east of UTC
 * @returns {Array<{category: string, days: Array}>}
 */
const getAllStatistics = async (childId, timeFilter, tzOffset) => {
    const { startDate, endDate, offMin } = getDateRange(timeFilter, tzOffset);

    console.log('[stats] getAllStatistics', {
        childId, timeFilter, offMin,
        startDate: startDate.toISOString(), endDate: endDate.toISOString()
    });

    const logs = await Log.find({
        childId,
        loggedAt: { $gte: startDate, $lte: endDate }
    }).sort({ loggedAt: 1 });

    console.log(`[stats] found ${logs.length} logs across all categories in range`);

    // Build a zero-filled day series lazily, only for categories actually present.
    const series = {};

    logs.forEach(log => {
        const cat = (log.category || '').toLowerCase();
        if (!cat) return;
        if (!series[cat]) {
            series[cat] = buildOrderedDays(startDate, endDate, offMin, timeFilter);
        }
        const { buckets, order } = series[cat];
        const localDate = toLocal(new Date(log.loggedAt), offMin);
        const label = labelFor(localDate, timeFilter);
        if (!buckets[label]) {
            buckets[label] = emptyBucket();
            order.push(label);
        }
        aggregateLog(buckets[label], cat, log.details || {});
    });

    // Dynamic array the client can iterate without knowing category names.
    const result = Object.keys(series)
        .sort()
        .map(cat => {
            const { buckets, order } = series[cat];
            return { category: cat, days: order.map(label => ({ label, ...buckets[label] })) };
        });

    console.log('[stats] all-categories result', result.map(r => r.category));
    return result;
};

/**
 * Get a quick summary of key metrics
 * @param {string} childId
 * @param {number} [tzOffset] - minutes east of UTC
 */
const getSummary = async (childId, tzOffset) => {
    const offMin = resolveOffset(tzOffset);
    const nowLocal = toLocal(new Date(), offMin);

    const todayStartLocal = new Date(nowLocal);
    todayStartLocal.setUTCHours(0, 0, 0, 0);
    const todayStart = fromLocal(todayStartLocal, offMin);

    const sevenDaysAgoLocal = new Date(todayStartLocal);
    sevenDaysAgoLocal.setUTCDate(sevenDaysAgoLocal.getUTCDate() - 6); // today + previous 6 = 7 days
    const sevenDaysAgo = fromLocal(sevenDaysAgoLocal, offMin);

    console.log('[stats] getSummary', {
        childId, offMin,
        todayStart: todayStart.toISOString(),
        sevenDaysAgo: sevenDaysAgo.toISOString()
    });

    // 1. Avg Sleep (last 7 days)
    const sleepLogs = await Log.find({
        childId,
        category: 'sleep',
        loggedAt: { $gte: sevenDaysAgo }
    });
    let totalSleepHours = 0;
    sleepLogs.forEach(log => {
        const d = log.details || {};
        if (d.startTime && d.endTime) {
            const dur = (new Date(d.endTime) - new Date(d.startTime)) / (1000 * 60 * 60);
            if (dur > 0) totalSleepHours += dur;
        }
    });
    const avgSleep = (totalSleepHours / 7).toFixed(1);

    // 2. Feedings (today)
    const feedingsToday = await Log.countDocuments({
        childId,
        category: 'feeding',
        loggedAt: { $gte: todayStart }
    });

    // 3. Weight (latest two growth logs)
    const growthLogs = await Log.find({
        childId,
        category: 'growth'
    }).sort({ loggedAt: -1 }).limit(2);

    const currentWeight = growthLogs[0]?.details?.weight || 0;
    const hasPrev = growthLogs.length > 1 && growthLogs[1]?.details?.weight != null;
    const prevWeight = hasPrev ? growthLogs[1].details.weight : currentWeight;
    const weightDiffNum = Number((currentWeight - prevWeight).toFixed(1));

    // 4. Diapers (today)
    const diapersToday = await Log.countDocuments({
        childId,
        category: 'diaper',
        loggedAt: { $gte: todayStart }
    });

    console.log('[stats] summary raw', {
        totalSleepHours, avgSleep, feedingsToday, currentWeight,
        prevWeight, hasPrev, weightDiffNum, diapersToday,
        sleepLogCount: sleepLogs.length, growthLogCount: growthLogs.length
    });

    let weightDiffLabel;
    if (!hasPrev) weightDiffLabel = 'No previous data';
    else if (weightDiffNum >= 0) weightDiffLabel = `+${weightDiffNum}kg this week`;
    else weightDiffLabel = `${weightDiffNum}kg this week`;

    return {
        avgSleep: `${avgSleep}h`,
        feedingsToday: `${feedingsToday}`,
        currentWeight: `${currentWeight}kg`,
        weightDiff: weightDiffLabel,
        diapersToday: `${diapersToday}`
    };
};

module.exports = {
    getStatistics,
    getAllStatistics,
    getSummary
};
