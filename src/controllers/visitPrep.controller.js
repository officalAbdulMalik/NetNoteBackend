const visitPrepService = require('../services/visitPrep.service');

const getVisitPrep = async (req, res, next) => {
    try {
        const { appointmentId } = req.query;
        if (!appointmentId) {
            return res.status(400).json({ success: false, error: 'appointmentId is required' });
        }
        const prep = await visitPrepService.getVisitPrepByAppointment(appointmentId);
        res.status(200).json({ success: true, data: prep });
    } catch (error) {
        next(error);
    }
};

const updateVisitPrep = async (req, res, next) => {
    try {
        const { appointmentId } = req.params;
        const prep = await visitPrepService.createOrUpdateVisitPrep(appointmentId, req.body);
        res.status(200).json({ success: true, data: prep });
    } catch (error) {
        next(error);
    }
};

const addQuestion = async (req, res, next) => {
    try {
        const { appointmentId } = req.params;
        const { text } = req.body;
        if (!text) {
            return res.status(400).json({ success: false, error: 'Question text is required' });
        }
        const prep = await visitPrepService.addQuestion(appointmentId, text);
        res.status(200).json({ success: true, data: prep });
    } catch (error) {
        next(error);
    }
};

const toggleQuestion = async (req, res, next) => {
    try {
        const { appointmentId, questionId } = req.params;
        const { isChecked } = req.body;
        const prep = await visitPrepService.toggleQuestion(appointmentId, questionId, isChecked);
        res.status(200).json({ success: true, data: prep });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getVisitPrep,
    updateVisitPrep,
    addQuestion,
    toggleQuestion
};
