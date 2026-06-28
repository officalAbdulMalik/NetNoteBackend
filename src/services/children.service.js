const Child = require('../models/Child');
const FamilyMember = require('../models/FamilyMember');

const createChild = async ({ createdBy, name, dateOfBirth, birthWeightKg, birthHeight, weightUnit, heightUnit, healthNotes, photoUrl, gender, scheduleRegion }) => {
    const dob = new Date(dateOfBirth);

    const child = await Child.create({
        createdBy,
        name,
        dateOfBirth: dob,
        birthWeightKg,
        birthHeight,
        weightUnit,
        heightUnit,
        healthNotes,
        photoUrl,
        gender,
        scheduleRegion
    });

    await FamilyMember.create({
        childId: child._id,
        userId: createdBy,
        role: 'admin',
        isActive: true
    });

    return { child };
};

const getMyChildren = async (userId) => {
    const members = await FamilyMember.find({ userId, isActive: true }).populate('childId');
    return members.map(m => ({
        child: m.childId,
        role: m.role
    }));
};

const getChildById = (childId) => {
    return Child.findById(childId);
};

const updateChild = (childId, data) => {
    const { name, photoUrl, gender, birthWeightKg, birthHeight, weightUnit, heightUnit, healthNotes } = data;
    return Child.findByIdAndUpdate(
        childId,
        { name, photoUrl, gender, birthWeightKg, birthHeight, weightUnit, heightUnit, healthNotes, updatedAt: Date.now() },
        { new: true }
    );
};

const updateChildPhoto = (childId, photoUrl) => {
    return Child.findByIdAndUpdate(
        childId,
        { photoUrl, updatedAt: Date.now() },
        { new: true }
    );
};

const getFamilyMembers = async (childId) => {
    const members = await FamilyMember.find({ childId, isActive: true }).populate({
        path: 'userId',
        select: 'fullName avatarUrl email'
    });
    return members;
};

const updateMemberRole = (childId, userId, role) => {
    return FamilyMember.findOneAndUpdate(
        { childId, userId },
        { role },
        { new: true }
    );
};

const removeMember = async (childId, userId) => {
    // Check if this is the last admin
    const admins = await FamilyMember.find({ childId, role: 'admin', isActive: true });
    const targetMember = await FamilyMember.findOne({ childId, userId, isActive: true });

    if (targetMember && targetMember.role === 'admin' && admins.length <= 1) {
        const error = new Error('Cannot remove the last admin');
        error.status = 400;
        error.code = 'LAST_ADMIN_REMOVAL';
        throw error;
    }

    return FamilyMember.findOneAndUpdate(
        { childId, userId },
        { isActive: false },
        { new: true }
    );
};

module.exports = {
    createChild,
    getMyChildren,
    getChildById,
    updateChild,
    updateChildPhoto,
    getFamilyMembers,
    updateMemberRole,
    removeMember
};
