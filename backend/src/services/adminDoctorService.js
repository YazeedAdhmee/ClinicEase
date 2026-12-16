// Admin management of doctors (BR-08: admins only; BR-09: admins create doctor accounts).
const bcrypt = require('bcryptjs');
const doctorRepository = require('../repositories/doctorRepository');
const serviceRepository = require('../repositories/serviceRepository');
const userRepository = require('../repositories/userRepository');
const appointmentRepository = require('../repositories/appointmentRepository');
const HttpError = require('../utils/httpError');
const { SALT_ROUNDS } = require('./authService');

// Shape of a doctor in admin responses (more details than the public one).
function toAdminDoctor(doctor) {
  return {
    id: doctor.id,
    fullName: doctor.user.fullName,
    email: doctor.user.email,
    phone: doctor.user.phone,
    isActive: doctor.user.isActive,
    specialty: doctor.specialty,
    bio: doctor.bio,
    services: doctor.services.map((link) => ({ id: link.service.id, name: link.service.name })),
  };
}

async function findDoctorOr404(id) {
  const doctor = await doctorRepository.findById(id);
  if (!doctor) {
    throw new HttpError(404, 'Doctor not found');
  }
  return doctor;
}

// Every id in serviceIds must be an existing service.
async function checkServicesExist(serviceIds) {
  const services = await serviceRepository.findByIds(serviceIds);
  if (services.length !== new Set(serviceIds).size) {
    throw new HttpError(400, 'One or more services do not exist');
  }
}

async function listDoctors() {
  const doctors = await doctorRepository.findAll();
  return doctors.map(toAdminDoctor);
}

async function createDoctor({ fullName, email, phone, password, specialty, bio, serviceIds = [] }) {
  const normalizedEmail = email.trim().toLowerCase();
  if (await userRepository.findByEmail(normalizedEmail)) {
    throw new HttpError(409, 'Email is already registered'); // BR-11
  }
  await checkServicesExist(serviceIds);

  const doctor = await doctorRepository.createWithUser({
    fullName: fullName.trim(),
    email: normalizedEmail,
    phone: phone || null,
    passwordHash: await bcrypt.hash(password, SALT_ROUNDS),
    specialty: specialty.trim(),
    bio: bio || null,
    serviceIds: [...new Set(serviceIds)],
  });
  return toAdminDoctor(doctor);
}

async function updateDoctor(id, { fullName, phone, isActive, specialty, bio, serviceIds }) {
  const doctor = await findDoctorOr404(id);
  if (serviceIds) {
    await checkServicesExist(serviceIds);
  }

  const updated = await doctorRepository.update(doctor, {
    fullName: fullName.trim(),
    phone: phone || null,
    isActive, // undefined = keep the current value
    specialty: specialty.trim(),
    bio: bio || null,
    serviceIds: serviceIds ? [...new Set(serviceIds)] : undefined,
  });
  return toAdminDoctor(updated);
}

// BR-10: a doctor with upcoming BOOKED appointments cannot be deleted,
// only deactivated (PUT with isActive: false).
async function deleteDoctor(id, now = new Date()) {
  const doctor = await findDoctorOr404(id);

  if (await appointmentRepository.countUpcomingBookedForDoctor(id, now) > 0) {
    throw new HttpError(409, 'This doctor has upcoming booked appointments. Deactivate the doctor instead.');
  }
  // Past appointments must stay for the attendance report.
  if (await appointmentRepository.countForDoctor(id) > 0) {
    throw new HttpError(409, 'This doctor has appointment history. Deactivate the doctor instead.');
  }

  await doctorRepository.delete(doctor);
}

module.exports = { listDoctors, createDoctor, updateDoctor, deleteDoctor, toAdminDoctor };
