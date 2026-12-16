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

// The patient id comes from the token, never from the URL,
// so a patient can only see their own appointments (TC-07).
async function listMine(req, res) {
  const appointments = await appointmentService.listPatientAppointments(req.user.id, req.query.scope);
  res.json({ appointments });
}

async function cancel(req, res) {
  const appointment = await appointmentService.cancelAppointment(req.user, Number(req.params.id));
  res.json({ appointment });
}

async function reschedule(req, res) {
  const appointment = await appointmentService.rescheduleAppointment(
    req.user,
    Number(req.params.id),
    req.body.startTime,
  );
  res.json({ appointment });
}

async function updateStatus(req, res) {
  const appointment = await appointmentService.updateStatusByDoctor(
    req.user.id,
    Number(req.params.id),
    req.body.status,
  );
  res.json({ appointment });
}

module.exports = { book, listMine, cancel, reschedule, updateStatus };
