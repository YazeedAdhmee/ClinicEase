// The logged-in doctor's own schedule (daily or weekly view).
const doctorRepository = require('../repositories/doctorRepository');
const appointmentRepository = require('../repositories/appointmentRepository');
const HttpError = require('../utils/httpError');
const { toAppointmentResponse } = require('./appointmentService');
const { parseDate, addDays, toDateText } = require('../utils/time');

// Finds the doctor profile that belongs to a DOCTOR user.
async function findDoctorForUser(userId) {
  const doctor = await doctorRepository.findByUserId(userId);
  if (!doctor) {
    throw new HttpError(404, 'Doctor profile not found');
  }
  return doctor;
}

// from/to are "YYYY-MM-DD" (both days included). If missing: today only.
async function getSchedule(userId, fromText, toText, now = new Date()) {
  const doctor = await findDoctorForUser(userId);

  const from = parseDate(fromText || toDateText(now));
  const to = parseDate(toText || fromText || toDateText(now));
  if (!from || !to) {
    throw new HttpError(400, 'from and to must be dates in the format YYYY-MM-DD');
  }
  if (to < from) {
    throw new HttpError(400, 'to must not be before from');
  }

  // addDays(to, 1): include the whole "to" day.
  const appointments = await appointmentRepository.findForDoctorBetween(doctor.id, from, addDays(to, 1));
  return appointments.map(toAppointmentResponse);
}

module.exports = { getSchedule, findDoctorForUser };
