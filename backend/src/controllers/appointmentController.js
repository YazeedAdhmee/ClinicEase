// Controllers for /api/appointments
const appointmentService = require('../services/appointmentService');

async function book(req, res) {
  const appointment = await appointmentService.bookAppointment(req.user.id, {
    doctorId: Number(req.body.doctorId),
    serviceId: Number(req.body.serviceId),
    startTime: req.body.startTime,
  });
  res.status(201).json({ appointment });
}

module.exports = { book };
