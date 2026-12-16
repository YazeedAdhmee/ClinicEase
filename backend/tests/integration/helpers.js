// Helpers shared by the integration tests: clean the test database,
// create users/doctors/services, and make login tokens.
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../../src/config/db');

// Deletes all rows (children first because of the foreign keys).
async function resetDatabase() {
  await prisma.appointment.deleteMany();
  await prisma.workingHour.deleteMany();
  await prisma.doctorService.deleteMany();
  await prisma.doctor.deleteMany();
  await prisma.service.deleteMany();
  await prisma.user.deleteMany();
}

let counter = 0;
function uniqueEmail(prefix) {
  counter += 1;
  return `${prefix}${counter}@test.com`;
}

async function createUser({ role = 'PATIENT', password = 'Password123!', fullName, email } = {}) {
  return prisma.user.create({
    data: {
      fullName: fullName || `Test ${role}`,
      email: email || uniqueEmail(role.toLowerCase()),
      // Low bcrypt cost only to keep the tests fast.
      passwordHash: await bcrypt.hash(password, 4),
      role,
    },
  });
}

function createService(name = `Service ${counter + 1}`) {
  counter += 1;
  return prisma.service.create({ data: { name } });
}

// A doctor who offers the given services and works every day 09:00–17:00.
async function createDoctor({ services = [], specialty = 'General Medicine', fullName } = {}) {
  const user = await createUser({ role: 'DOCTOR', fullName });
  const doctor = await prisma.doctor.create({
    data: {
      userId: user.id,
      specialty,
      services: { create: services.map((service) => ({ serviceId: service.id })) },
      workingHours: {
        create: [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({ dayOfWeek, startTime: '09:00', endTime: '17:00' })),
      },
    },
  });
  return { user, doctor };
}

// Same token the login endpoint would return.
function tokenFor(user) {
  return jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '24h' });
}

// "YYYY-MM-DD" for today + days (UTC).
function dateInDays(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

// Inserts an appointment directly (e.g. one in the past, which the API refuses).
function createAppointment({ patient, doctor, service, startTime, status = 'BOOKED' }) {
  return prisma.appointment.create({
    data: {
      patientId: patient.id,
      doctorId: doctor.id,
      serviceId: service.id,
      startTime,
      endTime: new Date(startTime.getTime() + 30 * 60 * 1000),
      status,
    },
  });
}

module.exports = {
  prisma,
  resetDatabase,
  createUser,
  createService,
  createDoctor,
  createAppointment,
  tokenFor,
  dateInDays,
};
