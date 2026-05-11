const vaccineService = require('../services/vaccine.service');
const Vaccine = require('../models/Vaccine');

const getVaccines = async (req, res, next) => {
    try {
        const { childId } = req.params;
        const vaccines = await vaccineService.getGrouped(childId);
        res.status(200).json({ success: true, data: vaccines });
    } catch (error) {
        next(error);
    }
};

const confirmHistory = async (req, res, next) => {
    try {
        const { childId } = req.params;
        const { givenIds, notGivenIds } = req.body;
        const result = await vaccineService.confirmHistory(childId, givenIds, notGivenIds);
        res.status(200).json({ success: true, data: result });
    } catch (error) {
        next(error);
    }
};

const updateVaccine = async (req, res, next) => {
    try {
        const { childId, vaccineId } = req.params;
        const updated = await Vaccine.findOneAndUpdate(
            { _id: vaccineId, childId },
            { ...req.body, updatedAt: Date.now() },
            { new: true }
        );
        if (!updated) {
            return res.status(404).json({ success: false, error: 'Vaccine not found' });
        }
        res.status(200).json({ success: true, data: updated });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getVaccines,
    confirmHistory,
    updateVaccine
};
