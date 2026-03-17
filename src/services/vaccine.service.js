const Vaccine = require('../models/Vaccine');

const dueAt = (dob, weeks) => {
    return new Date(dob.getTime() + weeks * 7 * 24 * 60 * 60 * 1000);
};

const classifyStatus = (dueDate) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dueDay = new Date(dueDate);
    dueDay.setHours(0, 0, 0, 0);

    const weeksUntilDue = (dueDay - today) / 604800000;

    if (weeksUntilDue > 0) return 'scheduled';
    if (weeksUntilDue >= -4) return 'overdue';
    return 'scheduled';
};

const getSchedule = (dob, region) => {
    const schedules = {
        us: [
            { vaccineName: 'HepB', dose: '1st', weeks: 0 },
            { vaccineName: 'HepB', dose: '2nd', weeks: 4 },
            { vaccineName: 'DTaP', dose: '1st', weeks: 8 },
            { vaccineName: 'Hib', dose: '1st', weeks: 8 },
            { vaccineName: 'IPV', dose: '1st', weeks: 8 },
            { vaccineName: 'PCV15', dose: '1st', weeks: 8 },
            { vaccineName: 'Rotavirus', dose: '1st', weeks: 8 },
            { vaccineName: 'DTaP', dose: '2nd', weeks: 16 },
            { vaccineName: 'Hib', dose: '2nd', weeks: 16 },
            { vaccineName: 'IPV', dose: '2nd', weeks: 16 },
            { vaccineName: 'PCV15', dose: '2nd', weeks: 16 },
            { vaccineName: 'Rotavirus', dose: '2nd', weeks: 16 },
            { vaccineName: 'DTaP', dose: '3rd', weeks: 24 },
            { vaccineName: 'HepB', dose: '3rd', weeks: 24 },
            { vaccineName: 'PCV15', dose: '3rd', weeks: 24 },
            { vaccineName: 'Influenza', dose: '1st', weeks: 24 },
            { vaccineName: 'MMR', dose: '1st', weeks: 52 },
            { vaccineName: 'Varicella', dose: '1st', weeks: 52 },
            { vaccineName: 'HepA', dose: '1st', weeks: 52 },
            { vaccineName: 'Hib', dose: '4th', weeks: 52 },
            { vaccineName: 'PCV15', dose: '4th', weeks: 52 },
            { vaccineName: 'DTaP', dose: '4th', weeks: 65 },
            { vaccineName: 'HepA', dose: '2nd', weeks: 78 },
            { vaccineName: 'MMR', dose: '2nd', weeks: 209 },
            { vaccineName: 'Varicella', dose: '2nd', weeks: 209 },
            { vaccineName: 'DTaP', dose: '5th', weeks: 209 },
            { vaccineName: 'IPV', dose: '4th', weeks: 209 }
        ],
        pk: [
            { vaccineName: 'BCG', dose: '1st', weeks: 0 },
            { vaccineName: 'OPV', dose: '0', weeks: 0 },
            { vaccineName: 'HepB', dose: '1st', weeks: 0 },
            { vaccineName: 'OPV', dose: '1st', weeks: 6 },
            { vaccineName: 'IPV', dose: '1st', weeks: 6 },
            { vaccineName: 'Pentavalent', dose: '1st', weeks: 6 },
            { vaccineName: 'PCV', dose: '1st', weeks: 6 },
            { vaccineName: 'Rotavirus', dose: '1st', weeks: 6 },
            { vaccineName: 'OPV', dose: '2nd', weeks: 10 },
            { vaccineName: 'Pentavalent', dose: '2nd', weeks: 10 },
            { vaccineName: 'PCV', dose: '2nd', weeks: 10 },
            { vaccineName: 'Rotavirus', dose: '2nd', weeks: 10 },
            { vaccineName: 'OPV', dose: '3rd', weeks: 14 },
            { vaccineName: 'Pentavalent', dose: '3rd', weeks: 14 },
            { vaccineName: 'PCV', dose: '3rd', weeks: 14 },
            { vaccineName: 'Rotavirus', dose: '3rd', weeks: 14 },
            { vaccineName: 'Measles/MR', dose: '1st', weeks: 39 },
            { vaccineName: 'Typhoid TCV', dose: '1st', weeks: 39 },
            { vaccineName: 'Vitamin A', dose: '1st', weeks: 39 },
            { vaccineName: 'MMR', dose: '1st', weeks: 65 },
            { vaccineName: 'Varicella', dose: '1st', weeks: 65 },
            { vaccineName: 'OPV booster', dose: '', weeks: 78 },
            { vaccineName: 'DTP booster', dose: '', weeks: 78 },
            { vaccineName: 'Measles/MR', dose: '2nd', weeks: 78 }
        ],
        gb: [
            { vaccineName: 'HepB', dose: '1st', weeks: 0 },
            { vaccineName: '6-in-1', dose: '1st', weeks: 8 },
            { vaccineName: 'MenB', dose: '1st', weeks: 8 },
            { vaccineName: 'Rotavirus', dose: '1st', weeks: 8 },
            { vaccineName: '6-in-1', dose: '2nd', weeks: 12 },
            { vaccineName: 'PCV', dose: '1st', weeks: 12 },
            { vaccineName: 'Rotavirus', dose: '2nd', weeks: 12 },
            { vaccineName: '6-in-1', dose: '3rd', weeks: 16 },
            { vaccineName: 'MenB', dose: '2nd', weeks: 16 },
            { vaccineName: 'Hib/MenC booster', dose: '', weeks: 52 },
            { vaccineName: 'MMR', dose: '1st', weeks: 52 },
            { vaccineName: 'PCV booster', dose: '', weeks: 52 },
            { vaccineName: 'MenB booster', dose: '', weeks: 52 },
            { vaccineName: 'MMR', dose: '2nd', weeks: 178 },
            { vaccineName: '4-in-1 preschool', dose: '', weeks: 178 }
        ],
        ae: [
            { vaccineName: 'BCG', dose: '1st', weeks: 0 },
            { vaccineName: 'HepB', dose: '1st', weeks: 0 },
            { vaccineName: 'DTaP-IPV-Hib', dose: '1st', weeks: 8 },
            { vaccineName: 'PCV13', dose: '1st', weeks: 8 },
            { vaccineName: 'Rotavirus', dose: '1st', weeks: 8 },
            { vaccineName: 'HepB', dose: '2nd', weeks: 8 },
            { vaccineName: 'DTaP-IPV-Hib', dose: '2nd', weeks: 16 },
            { vaccineName: 'PCV13', dose: '2nd', weeks: 16 },
            { vaccineName: 'Rotavirus', dose: '2nd', weeks: 16 },
            { vaccineName: 'DTaP-IPV-Hib', dose: '3rd', weeks: 24 },
            { vaccineName: 'HepB', dose: '3rd', weeks: 24 },
            { vaccineName: 'Influenza', dose: '1st', weeks: 24 },
            { vaccineName: 'MMR', dose: '1st', weeks: 52 },
            { vaccineName: 'Varicella', dose: '1st', weeks: 52 },
            { vaccineName: 'PCV13 booster', dose: '', weeks: 52 },
            { vaccineName: 'MenACWY', dose: '1st', weeks: 52 }
        ],
        who: [
            { vaccineName: 'BCG', dose: '1st', weeks: 0 },
            { vaccineName: 'HepB', dose: '1st', weeks: 0 },
            { vaccineName: 'OPV', dose: '0', weeks: 0 },
            { vaccineName: 'DTP-HepB-Hib', dose: '1st', weeks: 6 },
            { vaccineName: 'OPV/IPV', dose: '1st', weeks: 6 },
            { vaccineName: 'PCV', dose: '1st', weeks: 6 },
            { vaccineName: 'Rotavirus', dose: '1st', weeks: 6 },
            { vaccineName: 'DTP-HepB-Hib', dose: '2nd', weeks: 10 },
            { vaccineName: 'OPV/IPV', dose: '2nd', weeks: 10 },
            { vaccineName: 'PCV', dose: '2nd', weeks: 10 },
            { vaccineName: 'Rotavirus', dose: '2nd', weeks: 10 },
            { vaccineName: 'DTP-HepB-Hib', dose: '3rd', weeks: 14 },
            { vaccineName: 'OPV/IPV', dose: '3rd', weeks: 14 },
            { vaccineName: 'PCV booster', dose: '', weeks: 14 },
            { vaccineName: 'Measles/MR', dose: '1st', weeks: 39 },
            { vaccineName: 'Measles/MR', dose: '2nd', weeks: 65 }
        ]
    };

    const selected = schedules[region] || schedules['who'];
    return selected.map(v => ({
        vaccineName: v.vaccineName,
        dose: v.dose,
        dueDate: dueAt(dob, v.weeks)
    }));
};

const seedSchedule = async (childId, dob, region) => {
    const rawSchedule = getSchedule(dob, region);
    const ageInWeeks = (Date.now() - dob.getTime()) / 604800000;

    const vaccinesData = rawSchedule.map(v => {
        let status = 'scheduled';
        if (ageInWeeks > 2) {
            status = classifyStatus(v.dueDate);
        }
        return {
            childId,
            ...v,
            status
        };
    });

    const vaccines = await Vaccine.insertMany(vaccinesData);

    return {
        scheduled: vaccines.filter(v => v.status === 'scheduled'),
        overdue: vaccines.filter(v => v.status === 'overdue'),
        unknown: vaccines.filter(v => v.status === 'unknown')
    };
};

const getScheduleForChild = (childId) => {
    return Vaccine.find({ childId }).sort({ dueDate: 1 });
};

const getGrouped = async (childId) => {
    const all = await getScheduleForChild(childId);
    return {
        scheduled: all.filter(v => v.status === 'scheduled'),
        overdue: all.filter(v => v.status === 'overdue'),
        unknown: all.filter(v => v.status === 'unknown'),
        given: all.filter(v => v.status === 'given')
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
    seedSchedule,
    getScheduleForChild,
    getGrouped,
    confirmHistory
};
