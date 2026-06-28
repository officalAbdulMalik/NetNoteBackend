const appointmentService = require('../services/appointment.service');

const createAppointment = async (req, res, next) => {
    try {
        const { childId, type, dateTime, doctorName, title, location, notes, reminders, notifyCoParent, aiVisitPrep } = req.body;

        if (!childId || !dateTime || !title) {
            return res.status(400).json({
                success: false,
                error: 'childId, dateTime, and title are required',
                code: 'MISSING_FIELDS'
            });
        }

        const appointment = await appointmentService.createAppointment({
            childId,
            type,
            dateTime,
            doctorName,
            title,
            location,
            notes,
            reminders,
            notifyCoParent,
            aiVisitPrep,
            createdBy: req.user._id
        });

        res.status(201).json({
            success: true,
            data: appointment
        });
    } catch (error) {
        next(error);
    }
};

const getAppointments = async (req, res, next) => {
    try {
        const { childId, dateTime } = req.query;

        console.log('Child ID:', childId);
        if (dateTime) console.log('DateTime filter:', dateTime);

        if (!childId) {
            return res.status(400).json({
                success: false,
                error: 'childId is required',
                code: 'CHILD_ID_REQUIRED'
            });
        }

        const filters = { childId };
        if (dateTime) {
            filters.dateTime = dateTime;
        }

        const appointments = await appointmentService.getAppointments(filters);

        console.log('Appointments data:', appointments);

        res.status(200).json({
            success: true,
            data: appointments
        });
    } catch (error) {
        next(error);
    }
};

const getAppointmentById = async (req, res, next) => {
    try {
        const appointment = await appointmentService.getAppointmentById(req.params.id);
        if (!appointment) {
            return res.status(404).json({ success: false, error: 'Appointment not found', code: 'NOT_FOUND' });
        }
        res.status(200).json({ success: true, data: appointment });
    } catch (error) {
        next(error);
    }
};

const updateAppointment = async (req, res, next) => {
    try {
        const appointment = await appointmentService.updateAppointment(req.params.id, req.body);
        if (!appointment) {
            return res.status(404).json({ success: false, error: 'Appointment not found', code: 'NOT_FOUND' });
        }
        res.status(200).json({ success: true, data: appointment });
    } catch (error) {
        next(error);
    }
};

const deleteAppointment = async (req, res, next) => {
    try {
        const appointment = await appointmentService.deleteAppointment(req.params.id);
        if (!appointment) {
            return res.status(404).json({ success: false, error: 'Appointment not found', code: 'NOT_FOUND' });
        }
        res.status(200).json({ success: true, message: 'Appointment deleted successfully' });
    } catch (error) {
        next(error);
    }
};

const startVisit = async (req, res, next) => {
    try {
        const appointment = await appointmentService.startVisit(req.params.id);
        if (!appointment) {
            return res.status(404).json({ success: false, error: 'Appointment not found', code: 'NOT_FOUND' });
        }
        res.status(200).json({ success: true, data: appointment });
    } catch (error) {
        next(error);
    }
};

const endVisit = async (req, res, next) => {
    try {
        const appointment = await appointmentService.endVisit(req.params.id, {
            markCompleted: req.body.markCompleted
        });
        if (!appointment) {
            return res.status(404).json({ success: false, error: 'Appointment not found', code: 'NOT_FOUND' });
        }
        res.status(200).json({ success: true, data: appointment });
    } catch (error) {
        next(error);
    }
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
