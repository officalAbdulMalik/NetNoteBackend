const Vaccine = require('../models/Vaccine');


const getScheduleForChild = (childId) => {
    return Vaccine.find({ childId }).sort({ dueDate: 1 });
};

const getGrouped = async (childId) => {
    const all = await getScheduleForChild(childId);

    let nextVaccine = all.find(v => v.status !== 'given');
    let nextUpcomingPeriod = nextVaccine ? (nextVaccine.period || 'Other') : null;

    const groupedByPeriodMap = new Map();

    all.forEach(v => {
        const p = v.period || 'Other';
        if (!groupedByPeriodMap.has(p)) {
            groupedByPeriodMap.set(p, []);
        }
        groupedByPeriodMap.get(p).push(v);
    });

    const scheduleList = Array.from(groupedByPeriodMap.entries()).map(([period, vaccines]) => ({
        period,
        vaccines
    }));

    return {
        nextUpcomingPeriod,
        schedule: scheduleList
    };
};

const confirmHistory = async (childId, givenIds, notGivenIds) => {
    await Vaccine.updateMany(
        { _id: { $in: givenIds }, childId },
        { status: 'given', givenDate: new Date() }
    );

    await Vaccine.updateMany(
        { _id: { $in: notGivenIds }, childId },
        { status: 'overdue' }
    );

    return { updated: givenIds.length + notGivenIds.length };
};

module.exports = {
    getScheduleForChild,
    getGrouped,
    confirmHistory
};
