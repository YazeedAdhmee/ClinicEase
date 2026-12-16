// Business rules for appointments: booking (and later cancel, reschedule...).
const appointmentRepository = require('../repositories/appointmentRepository');
const doctorRepository = require('../repositories/doctorRepository');
const serviceRepository = require('../repositories/serviceRepository');
const HttpError = require('../utils/httpError');
const { isWithinBookingWindow } = require('./slotService');
const { SLOT_MINUTES, timeToMinutes, addMinutes } = require('../utils/time');

const PATIENT_CHANGE_LIMIT_HOURS = 2; // BR-05
// BR-06: the statuses a doctor may set (from BOOKED).
const DOCTOR_STATUSES = ['COMPLETED', 'NO_SHOW'];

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

// BR-05: a patient may cancel or reschedule only if the appointment starts
// at least 2 hours from now.
function canPatientChange(startTime, now) {
  const limitMs = PATIENT_CHANGE_LIMIT_HOURS * 60 * 60 * 1000;
  return startTime.getTime() - now.getTime() >= limitMs;
}

// Loads an appointment and checks that a patient owns it.
async function findAppointmentForUser(user, appointmentId) {
  const appointment = await appointmentRepository.findById(appointmentId);
  if (!appointment) {
    throw new HttpError(404, 'Appointment not found');
  }
  if (user.role === 'PATIENT' && appointment.patientId !== user.id) {
    throw new HttpError(403, 'You can only change your own appointments');
  }
  return appointment;
}

// PATCH /appointments/:id/cancel  (patient: own + BR-05; admin: any time before start)
async function cancelAppointment(user, appointmentId, now = new Date()) {
  const appointment = await findAppointmentForUser(user, appointmentId);

  // BR-06: only BOOKED -> CANCELLED is allowed.
  if (appointment.status !== 'BOOKED') {
    throw new HttpError(400, 'Only booked appointments can be cancelled');
  }
  if (user.role === 'PATIENT' && !canPatientChange(appointment.startTime, now)) {
    throw new HttpError(400, 'Appointments can only be cancelled at least 2 hours before they start');
  }
  if (user.role === 'ADMIN' && appointment.startTime <= now) {
    throw new HttpError(400, 'This appointment has already started');
  }

  const updated = await appointmentRepository.updateStatus(appointmentId, 'CANCELLED');
  return toAppointmentResponse(updated);
}

// PATCH /appointments/:id/reschedule  (patient, own appointment)
// BR-06: the appointment stays BOOKED and only gets a new time.
async function rescheduleAppointment(user, appointmentId, startTime, now = new Date()) {
  const appointment = await findAppointmentForUser(user, appointmentId);

  if (appointment.status !== 'BOOKED') {
    throw new HttpError(400, 'Only booked appointments can be rescheduled');
  }
  // BR-05: at least 2 hours before the CURRENT start time.
  if (!canPatientChange(appointment.startTime, now)) {
    throw new HttpError(400, 'Appointments can only be rescheduled at least 2 hours before they start');
  }

  const newStart = parseStartTime(startTime);
  if (newStart.getTime() === appointment.startTime.getTime()) {
    throw new HttpError(400, 'The new time is the same as the current time');
  }
  await checkSlotRules(appointment.doctorId, newStart, now);

  // Same transaction idea as booking (NFR-05).
  return appointmentRepository.transaction(async (tx) => {
    if (await appointmentRepository.findBookedForDoctorAt(appointment.doctorId, newStart, tx)) {
      throw new HttpError(409, 'This time slot is already booked');
    }
    if (await appointmentRepository.findBookedForPatientAt(appointment.patientId, newStart, tx)) {
      throw new HttpError(409, 'You already have an appointment at this time');
    }
    const updated = await appointmentRepository.updateTime(
      appointmentId,
      newStart,
      addMinutes(newStart, SLOT_MINUTES),
      tx,
    );
    return toAppointmentResponse(updated);
  });
}

// PATCH /appointments/:id/status  (doctor)
// BR-07: only the assigned doctor, and only after the start time.
async function updateStatusByDoctor(userId, appointmentId, status, now = new Date()) {
  if (!DOCTOR_STATUSES.includes(status)) {
    throw new HttpError(400, 'status must be COMPLETED or NO_SHOW');
  }

  const appointment = await appointmentRepository.findById(appointmentId);
  if (!appointment) {
    throw new HttpError(404, 'Appointment not found');
  }
  const doctor = await doctorRepository.findByUserId(userId);
  if (!doctor || appointment.doctorId !== doctor.id) {
    throw new HttpError(403, 'Only the assigned doctor can update this appointment');
  }
  if (appointment.status !== 'BOOKED') {
    throw new HttpError(400, 'Only booked appointments can be marked');
  }
  if (appointment.startTime > now) {
    throw new HttpError(400, 'An appointment can only be marked after it has started');
  }

  const updated = await appointmentRepository.updateStatus(appointmentId, status);
  return toAppointmentResponse(updated);
}

module.exports = {
  updateStatusByDoctor,
  rescheduleAppointment,
  bookAppointment,
  listPatientAppointments,
  cancelAppointment,
  canPatientChange,
  findAppointmentForUser,
  checkSlotRules,
  parseStartTime,
  toAppointmentResponse,
};
