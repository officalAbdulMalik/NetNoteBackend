const Appointment = require('../models/Appointment');
const visitPrepService = require('./visitPrep.service');

const createAppointment = async (data) => {
    const appointment = new Appointment(data);
    const savedAppointment = await appointment.save();

    // Trigger AI Visit Prep generation if enabled
    if (savedAppointment.aiVisitPrep !== false) {
        // Fire and forget
        visitPrepService.generateAndSaveVisitPrep(savedAppointment._id)
            .catch(err => console.error('Failed to generate visit prep AI:', err));
    }

    return savedAppointment;
};

const getAppointments = async (filters) => {
    console.log('Filters:', filters);
    
    return await Appointment.find(filters)
        .populate('visitPrep')
        .sort({ dateTime: 1 });
};

const getAppointmentById = async (id) => {
    return await Appointment.findById(id).populate('visitPrep');
};

const updateAppointment = async (id, data) => {
    const appointment = await Appointment.findByIdAndUpdate(
        id,
        { ...data, updatedAt: Date.now() },
        { new: true, runValidators: true }
    ).populate('visitPrep');

    return appointment;
};

const deleteAppointment = async (id) => {
    return await Appointment.findByIdAndDelete(id);
};

module.exports = {
    createAppointment,
    getAppointments,
    getAppointmentById,
    updateAppointment,
    deleteAppointment
};
