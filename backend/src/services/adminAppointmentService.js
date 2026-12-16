// Admin view of all appointments, with optional filters.
// (Admins cancel with PATCH /appointments/:id/cancel, see appointmentService.)
const appointmentRepository = require('../repositories/appointmentRepository');
const HttpError = require('../utils/httpError');
const { toAppointmentResponse } = require('./appointmentService');
const { parseDate, addDays } = require('../utils/time');

const STATUSES = ['BOOKED', 'CANCELLED', 'COMPLETED', 'NO_SHOW'];

// GET /admin/appointments?date=YYYY-MM-DD&doctorId=1&status=BOOKED
async function listAppointments({ date, doctorId, status }) {
  const filters = { doctorId, status };

  if (date) {
    const day = parseDate(date);
    if (!day) {
      throw new HttpError(400, 'date must be a valid date in the format YYYY-MM-DD');
    }
    filters.from = day;
    filters.to = addDays(day, 1);
  }
  if (status && !STATUSES.includes(status)) {
    throw new HttpError(400, `status must be one of ${STATUSES.join(', ')}`);
  }

  const appointments = await appointmentRepository.findAll(filters);
  return appointments.map(toAppointmentResponse);
}

module.exports = { listAppointments, STATUSES };
