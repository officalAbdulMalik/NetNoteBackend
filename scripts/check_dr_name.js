const mongoose = require('mongoose');
const env = require('../src/config/env');
const appointmentService = require('../src/services/appointment.service');
const Child = require('../src/models/Child');
const User = require('../src/models/User');

async function check() {
    try {
        await mongoose.connect(env.mongodbUri);
        const child = await Child.findOne();
        const user = await User.findOne();

        if (!child || !user) return;

        const appointment = await appointmentService.createAppointment({
            childId: child._id,
            createdBy: user._id,
            title: 'Dr Checkup Test',
            type: 'doctorVisit',
            dateTime: new Date(Date.now() + 86400000),
            doctorName: 'Dr. Gregory House'
        });

        console.log('Created Appointment:', JSON.stringify(appointment, null, 2));
        console.log('Doctor Name check:', appointment.doctorName);

    } catch (error) {
        console.error('Check failed:', error);
    } finally {
        await mongoose.connection.close();
    }
}

check();
