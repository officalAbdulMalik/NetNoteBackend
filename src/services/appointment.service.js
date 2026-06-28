const Appointment = require('../models/Appointment');
const visitPrepService = require('./visitPrep.service');
const notificationService = require('./notification.service');

const createAppointment = async (data) => {
    const appointment = new Appointment(data);
    const savedAppointment = await appointment.save();

    // Trigger AI Visit Prep generation if enabled
    if (savedAppointment.aiVisitPrep !== false) {
        // Fire and forget
        visitPrepService.generateAndSaveVisitPrep(savedAppointment._id)
            .catch(err => console.error('Failed to generate visit prep AI:', err));
    }

    // Notify the creator and all caregivers about the new appointment.
    try {
        await notificationService.notifyCaregivers({
            childId: savedAppointment.childId,
            actorUserId: data.createdBy,
            category: 'appointment',
            content: ({ actorName, childName }) => ({
                title: `${actorName} scheduled an appointment`,
                subtitle: savedAppointment.title
                    ? `${savedAppointment.title} for ${childName}`
                    : `New appointment for ${childName}`,
                actions: [
                    {
                        label: 'View appointment',
                        actionType: 'view_appointment',
                        payload: {
                            appointmentId: String(savedAppointment._id),
                            childId: String(savedAppointment.childId)
                        }
                    }
                ],
                data: {
                    type: 'appointment',
                    appointmentId: String(savedAppointment._id),
                    childId: String(savedAppointment.childId)
                }
            })
        });
    } catch (err) {
        console.error('Failed to notify caregivers of new appointment:', err?.message || err);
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

const startVisit = async (id) => {
    return await Appointment.findByIdAndUpdate(
        id,
        { visitStartedAt: new Date(), updatedAt: Date.now() },
        { new: true }
    ).populate('visitPrep');
};

const endVisit = async (id, { markCompleted } = {}) => {
    const update = { visitStartedAt: null, updatedAt: Date.now() };
    if (markCompleted) update.status = 'completed';
    return await Appointment.findByIdAndUpdate(
        id,
        update,
        { new: true }
    ).populate('visitPrep');
};

module.exports = {
    createAppointment,
    getAppointments,
    getAppointmentById,
    updateAppointment,
    deleteAppointment,
    startVisit,
    endVisit
};
