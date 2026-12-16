// Free 30-minute slots of a doctor on one date.
const doctorRepository = require('../repositories/doctorRepository');
const appointmentRepository = require('../repositories/appointmentRepository');
const HttpError = require('../utils/httpError');
const {
  SLOT_MINUTES,
  MAX_DAYS_AHEAD,
  timeToMinutes,
  minutesToTime,
  parseDate,
  combineDateAndTime,
  addDays,
  toTimeText,
} = require('../utils/time');

// BR-04: cut working hours into 30-minute slots.
// ("09:00", "10:30") -> ["09:00", "09:30", "10:00"]
// A slot must END by the end time, so ("09:00", "10:15") -> ["09:00", "09:30"].
function generateSlots(startTime, endTime) {
  const slots = [];
  const end = timeToMinutes(endTime);
  for (let minute = timeToMinutes(startTime); minute + SLOT_MINUTES <= end; minute += SLOT_MINUTES) {
    slots.push(minutesToTime(minute));
  }
  return slots;
}

// BR-03: only future slots, at most 30 days ahead.
function isWithinBookingWindow(start, now) {
  return start > now && start <= addDays(now, MAX_DAYS_AHEAD);
}

async function getFreeSlots(doctorId, dateText, now = new Date()) {
  const date = parseDate(dateText);
  if (!date) {
    throw new HttpError(400, 'date must be a valid date in the format YYYY-MM-DD');
  }

  const doctor = await doctorRepository.findById(doctorId);
  if (!doctor || !doctor.user.isActive) {
    throw new HttpError(404, 'Doctor not found');
  }

  // No working hours on this weekday -> no slots.
  const hours = await doctorRepository.findWorkingHour(doctorId, date.getUTCDay());
  if (!hours) {
    return [];
  }

  // Times already taken by BOOKED appointments on this date (BR-01).
  const booked = await appointmentRepository.findBookedForDoctorBetween(doctorId, date, addDays(date, 1));
  const bookedTimes = booked.map((appointment) => toTimeText(appointment.startTime));

  return generateSlots(hours.startTime, hours.endTime).filter((time) => {
    const start = combineDateAndTime(dateText, time);
    return isWithinBookingWindow(start, now) && !bookedTimes.includes(time);
  });
}

module.exports = { generateSlots, isWithinBookingWindow, getFreeSlots };
