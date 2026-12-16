// Business rules for appointments: booking (and later cancel, reschedule...).
const appointmentRepository = require('../repositories/appointmentRepository');
const doctorRepository = require('../repositories/doctorRepository');
const serviceRepository = require('../repositories/serviceRepository');
const HttpError = require('../utils/httpError');
const { isWithinBookingWindow } = require('./slotService');
const { SLOT_MINUTES, timeToMinutes, addMinutes } = require('../utils/time');

// Shape of an appointment in API responses.
function toAppointmentResponse(appointment) {
  return {
    id: appointment.id,
    startTime: appointment.startTime,
    endTime: appointment.endTime,
    status: appointment.status,
    doctor: {
      id: appointment.doctor.id,
      fullName: appointment.doctor.user.fullName,
      specialty: appointment.doctor.specialty,
    },
    service: appointment.service,
    patient: appointment.patient,
  };
}

// "2026-12-20T09:30:00.000Z" -> Date, or 400 if it is not a valid date.
function parseStartTime(text) {
  const start = new Date(text);
  if (typeof text !== 'string' || Number.isNaN(start.getTime())) {
    throw new HttpError(400, 'startTime must be a valid ISO date-time');
  }
  return start;
}

// Rules every new start time must follow (used by booking and rescheduling).
async function checkSlotRules(doctorId, start, now) {
  // BR-04: slots start on the hour or half hour.
  const minutesOfDay = start.getUTCHours() * 60 + start.getUTCMinutes();
  if (minutesOfDay % SLOT_MINUTES !== 0 || start.getUTCSeconds() !== 0 || start.getUTCMilliseconds() !== 0) {
    throw new HttpError(400, 'startTime must be at the start of a 30-minute slot');
  }

  // BR-03: future, at most 30 days ahead.
  if (!isWithinBookingWindow(start, now)) {
    throw new HttpError(400, 'Appointments must be in the future and at most 30 days ahead');
  }

  // BR-03: inside the doctor's working hours for that weekday.
  const hours = await doctorRepository.findWorkingHour(doctorId, start.getUTCDay());
  const insideHours = hours
    && minutesOfDay >= timeToMinutes(hours.startTime)
    && minutesOfDay + SLOT_MINUTES <= timeToMinutes(hours.endTime);
  if (!insideHours) {
    throw new HttpError(400, "This time is outside the doctor's working hours");
  }
}

async function bookAppointment(patientId, { doctorId, serviceId, startTime }, now = new Date()) {
  const start = parseStartTime(startTime);

  const doctor = await doctorRepository.findById(doctorId);
  if (!doctor || !doctor.user.isActive) {
    throw new HttpError(404, 'Doctor not found');
  }
  const service = await serviceRepository.findById(serviceId);
  if (!service || !service.isActive) {
    throw new HttpError(404, 'Service not found');
  }
  if (!doctor.services.some((link) => link.serviceId === serviceId)) {
    throw new HttpError(400, 'This doctor does not offer this service');
  }

  await checkSlotRules(doctorId, start, now);

  // Check and insert inside ONE transaction, so two patients cannot
  // book the same slot at the same moment (NFR-05).
  return appointmentRepository.transaction(async (tx) => {
    // BR-01: no double booking for the doctor.
    if (await appointmentRepository.findBookedForDoctorAt(doctorId, start, tx)) {
      throw new HttpError(409, 'This time slot is already booked');
    }
    // BR-02: the patient cannot have two appointments at the same time.
    if (await appointmentRepository.findBookedForPatientAt(patientId, start, tx)) {
      throw new HttpError(409, 'You already have an appointment at this time');
    }

    const appointment = await appointmentRepository.create(
      {
        patientId,
        doctorId,
        serviceId,
        startTime: start,
        endTime: addMinutes(start, SLOT_MINUTES), // BR-04
        status: 'BOOKED', // BR-06
      },
      tx,
    );
    return toAppointmentResponse(appointment);
  });
}

// GET /appointments/me?scope=upcoming|past (a patient sees only their own).
async function listPatientAppointments(patientId, scope = 'upcoming', now = new Date()) {
  if (scope !== 'upcoming' && scope !== 'past') {
    throw new HttpError(400, 'scope must be "upcoming" or "past"');
  }
  const appointments = await appointmentRepository.findForPatient(patientId, {
    upcoming: scope === 'upcoming',
    now,
  });
  return appointments.map(toAppointmentResponse);
}

module.exports = { bookAppointment, listPatientAppointments, checkSlotRules, parseStartTime, toAppointmentResponse };
