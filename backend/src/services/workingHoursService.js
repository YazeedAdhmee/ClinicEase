// Admin sets the weekly working hours of a doctor (BR-08).
const doctorRepository = require('../repositories/doctorRepository');
const HttpError = require('../utils/httpError');
const { SLOT_MINUTES, TIME_PATTERN, timeToMinutes } = require('../utils/time');

// Only the fields we store, e.g. { dayOfWeek: 0, startTime: '09:00', endTime: '13:00' }.
function toWorkingHourResponse(row) {
  return { dayOfWeek: row.dayOfWeek, startTime: row.startTime, endTime: row.endTime };
}

// Checks the list sent by the admin. Returns an error message, or null if valid.
function findWorkingHoursError(rows) {
  const seenDays = [];
  for (const row of rows) {
    if (!Number.isInteger(row.dayOfWeek) || row.dayOfWeek < 0 || row.dayOfWeek > 6) {
      return 'dayOfWeek must be a whole number from 0 (Sunday) to 6 (Saturday)';
    }
    if (seenDays.includes(row.dayOfWeek)) {
      return 'Each day can appear only once';
    }
    seenDays.push(row.dayOfWeek);

    if (!TIME_PATTERN.test(row.startTime) || !TIME_PATTERN.test(row.endTime)) {
      return 'startTime and endTime must be in the format HH:MM';
    }
    const start = timeToMinutes(row.startTime);
    const end = timeToMinutes(row.endTime);
    // Slots start on :00 or :30 (BR-04), so working hours must too.
    if (start % SLOT_MINUTES !== 0 || end % SLOT_MINUTES !== 0) {
      return 'Working hours must start and end on the hour or half hour';
    }
    if (start >= end) {
      return 'startTime must be before endTime';
    }
  }
  return null;
}

async function findDoctorOr404(doctorId) {
  const doctor = await doctorRepository.findById(doctorId);
  if (!doctor) {
    throw new HttpError(404, 'Doctor not found');
  }
}

async function getWorkingHours(doctorId) {
  await findDoctorOr404(doctorId);
  const rows = await doctorRepository.findWorkingHours(doctorId);
  return rows.map(toWorkingHourResponse);
}

// Replaces the whole week. Days not in the list = the doctor does not work.
async function setWorkingHours(doctorId, rows) {
  await findDoctorOr404(doctorId);
  const error = findWorkingHoursError(rows);
  if (error) {
    throw new HttpError(400, error);
  }
  const saved = await doctorRepository.replaceWorkingHours(
    doctorId,
    rows.map(toWorkingHourResponse),
  );
  return saved.map(toWorkingHourResponse);
}

module.exports = { getWorkingHours, setWorkingHours, findWorkingHoursError };
