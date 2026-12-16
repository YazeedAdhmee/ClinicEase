// Controller for GET /api/admin/appointments
const adminAppointmentService = require('../services/adminAppointmentService');

async function list(req, res) {
  const appointments = await adminAppointmentService.listAppointments({
    date: req.query.date || undefined,
    doctorId: req.query.doctorId ? Number(req.query.doctorId) : undefined,
    status: req.query.status || undefined,
  });
  res.json({ appointments });
}

module.exports = { list };
