const childrenService = require('../services/children.service');
const vaccineService = require('../services/vaccine.service');
const { saveImage, deleteImageIfLocal, toAbsoluteUrl } = require('../utils/fileStorage');

const createChild = async (req, res, next) => {
    try {
        const {
            name,
            dateOfBirth,
            birthWeightKg,
            birthHeight,
            weightUnit,
            heightUnit,
            healthNotes,
            photoUrl,
            gender,
            scheduleRegion
        } = req.body;

        if (!name || !dateOfBirth || !gender || !scheduleRegion) {
            return res.status(400).json({
                success: false,
                error: 'Enter all the required fields',
                fields: ['name', 'dateOfBirth', 'gender', 'scheduleRegion'],
                code: 'MISSING_FIELDS'
            });
        }

        // If a file was uploaded (multipart), save it to disk and store its
        // URL. Otherwise fall back to a photoUrl string passed in the body.
        const resolvedPhotoUrl = req.file
            ? toAbsoluteUrl(req, saveImage(req.file.buffer, req.file.mimetype, 'children'))
            : photoUrl;

        const { child } = await childrenService.createChild({
            createdBy: req.user._id,
            name,
            dateOfBirth,
            birthWeightKg,
            birthHeight,
            weightUnit,
            heightUnit,
            healthNotes,
            photoUrl: resolvedPhotoUrl,
            gender,
            scheduleRegion
        });

        res.status(201).json({
            success: true,
            child
        });
    } catch (error) {
        next(error);
    }
};

const getMyChildren = async (req, res, next) => {
    try {
        const children = await childrenService.getMyChildren(req.user._id);
        res.status(200).json({
            success: true,
            children
        });
    } catch (error) {
        next(error);
    }
};

const getChildById = async (req, res, next) => {
    try {
        const child = await childrenService.getChildById(req.params.childId);
        if (!child) {
            return res.status(404).json({ success: false, error: 'Child not found', code: 'NOT_FOUND' });
        }
        res.status(200).json({
            success: true,
            child
        });
    } catch (error) {
        next(error);
    }
};

const updateChild = async (req, res, next) => {
    try {
        const child = await childrenService.updateChild(req.params.childId, req.body);
        res.status(200).json({
            success: true,
            child
        });
    } catch (error) {
        next(error);
    }
};

const updateChildPhoto = async (req, res, next) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                error: 'No image file provided (field name: "photo")',
                code: 'NO_FILE'
            });
        }

        const existingChild = await childrenService.getChildById(req.params.childId);
        const newPhotoUrl = toAbsoluteUrl(req, saveImage(req.file.buffer, req.file.mimetype, 'children'));
        const child = await childrenService.updateChildPhoto(req.params.childId, newPhotoUrl);

        if (existingChild?.photoUrl) {
            deleteImageIfLocal(existingChild.photoUrl);
        }

        res.status(200).json({
            success: true,
            child
        });
    } catch (error) {
        next(error);
    }
};

const getFamilyMembers = async (req, res, next) => {
    try {
        const members = await childrenService.getFamilyMembers(req.params.childId);
        res.status(200).json({
            success: true,
            members
        });
    } catch (error) {
        next(error);
    }
};

const updateMemberRole = async (req, res, next) => {
    try {
        const { role } = req.body;
        await childrenService.updateMemberRole(req.params.childId, req.params.userId, role);
        res.status(200).json({
            success: true,
            message: 'Role updated'
        });
    } catch (error) {
        next(error);
    }
};

const removeMember = async (req, res, next) => {
    try {
        await childrenService.removeMember(req.params.childId, req.params.userId);
        res.status(200).json({
            success: true,
            message: 'Member removed'
        });
    } catch (error) {
        next(error);
    }
};

const leaveChild = async (req, res, next) => {
    try {
        await childrenService.removeMember(req.params.childId, req.user._id);
        res.status(200).json({
            success: true,
            message: 'You have left this child\'s care team'
        });
    } catch (error) {
        next(error);
    }
};

const getVaccines = async (req, res, next) => {
    try {
        const grouped = await vaccineService.getGrouped(req.params.childId);
        res.status(200).json({
            success: true,
            grouped
        });
    } catch (error) {
        next(error);
    }
};

const confirmVaccineHistory = async (req, res, next) => {
    try {
        const { givenIds, notGivenIds } = req.body;
        const result = await vaccineService.confirmHistory(req.params.childId, givenIds, notGivenIds);
        res.status(200).json({
            success: true,
            result
        });
    } catch (error) {
        next(error);
    }
};

const updateVaccine = async (req, res, next) => {
    try {
        const Vaccine = require('../models/Vaccine');
        const updated = await Vaccine.findOneAndUpdate(
            { _id: req.params.vaccineId, childId: req.params.childId },
            { ...req.body, updatedAt: Date.now() },
            { new: true }
        );
        res.status(200).json({
            success: true,
            updated
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    createChild,
    getMyChildren,
    getChildById,
    updateChild,
    updateChildPhoto,
    getFamilyMembers,
    updateMemberRole,
    removeMember,
    leaveChild,
    getVaccines,
    confirmVaccineHistory,
    updateVaccine
};
