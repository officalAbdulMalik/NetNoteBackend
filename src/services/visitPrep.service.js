const VisitPrep = require('../models/VisitPrep');
const Child = require('../models/Child');
const Log = require('../models/Log');
const Appointment = require('../models/Appointment');
const aiInsightService = require('./ai_insight.service');

const getVisitPrepByAppointment = async (appointmentId) => {
    return await VisitPrep.findOne({ appointmentId });
};

const createOrUpdateVisitPrep = async (appointmentId, data) => {
    return await VisitPrep.findOneAndUpdate(
        { appointmentId },
        { ...data, appointmentId, updatedAt: Date.now() },
        { new: true, upsert: true, runValidators: true }
    );
};

const addQuestion = async (appointmentId, questionText) => {
    return await VisitPrep.findOneAndUpdate(
        { appointmentId },
        { $push: { questions: { text: questionText, isChecked: false, isAiGenerated: false } } },
        { new: true }
    );
};

const toggleQuestion = async (appointmentId, questionId, isChecked) => {
    return await VisitPrep.findOneAndUpdate(
        { appointmentId, "questions._id": questionId },
        { $set: { "questions.$.isChecked": isChecked } },
        { new: true }
    );
};

const generateAndSaveVisitPrep = async (appointmentId) => {
    try {
        const appointment = await Appointment.findById(appointmentId);
        if (!appointment) return null;

        const child = await Child.findById(appointment.childId);
        const logs = await Log.find({ childId: appointment.childId })
            .sort({ loggedAt: -1 })
            .limit(50);

        const aiResult = await aiInsightService.generateVisitPrepAI(child, logs, appointment);
        if (!aiResult) return null;

        return await VisitPrep.findOneAndUpdate(
            { appointmentId },
            { 
                ...aiResult, 
                childId: appointment.childId, 
                appointmentId, 
                updatedAt: Date.now() 
            },
            { new: true, upsert: true }
        );
    } catch (error) {
        console.error('Error in generateAndSaveVisitPrep:', error);
        return null;
    }
};

module.exports = {
    getVisitPrepByAppointment,
    createOrUpdateVisitPrep,
    addQuestion,
    toggleQuestion,
    generateAndSaveVisitPrep
};
