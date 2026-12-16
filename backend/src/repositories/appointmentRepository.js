// REPOSITORY PATTERN: the only place that queries the "appointments" table.
// (See userRepository.js for why we use repositories.)
//
// Functions that take a "db" parameter can run inside a transaction:
// the service passes the transaction client "tx" as db. Without it they
// use the normal shared client.
const prisma = require('../config/db');

// Related data returned with every appointment (never password hashes).
const appointmentInclude = {
  patient: { select: { id: true, fullName: true, email: true, phone: true } },
  doctor: { include: { user: { select: { fullName: true } } } },
  service: { select: { id: true, name: true } },
};

const appointmentRepository = {
  // Runs work(tx) as ONE database transaction (NFR-05). SERIALIZABLE means
  // PostgreSQL makes concurrent transactions behave as if they ran one
  // after another; if two bookings clash, one of them fails (we answer 409).
  transaction(work) {
    return prisma.$transaction(work, { isolationLevel: 'Serializable' });
  },

  // BOOKED appointments of one doctor with a start time in [from, to).
  findBookedForDoctorBetween(doctorId, from, to) {
    return prisma.appointment.findMany({
      where: { doctorId, status: 'BOOKED', startTime: { gte: from, lt: to } },
    });
  },

  findById(id, db = prisma) {
    return db.appointment.findUnique({ where: { id }, include: appointmentInclude });
  },

  updateStatus(id, status) {
    return prisma.appointment.update({ where: { id }, data: { status }, include: appointmentInclude });
  },

  updateTime(id, startTime, endTime, db = prisma) {
    return db.appointment.update({ where: { id }, data: { startTime, endTime }, include: appointmentInclude });
  },

  findBookedForDoctorAt(doctorId, startTime, db = prisma) {
    return db.appointment.findFirst({ where: { doctorId, startTime, status: 'BOOKED' } });
  },

  findBookedForPatientAt(patientId, startTime, db = prisma) {
    return db.appointment.findFirst({ where: { patientId, startTime, status: 'BOOKED' } });
  },

  // A patient's appointments: upcoming (start >= now, soonest first)
  // or past (start < now, most recent first).
  findForPatient(patientId, { upcoming, now }) {
    return prisma.appointment.findMany({
      where: { patientId, startTime: upcoming ? { gte: now } : { lt: now } },
      include: appointmentInclude,
      orderBy: { startTime: upcoming ? 'asc' : 'desc' },
    });
  },

  // All appointments (any status) of one doctor with a start time in [from, to).
  findForDoctorBetween(doctorId, from, to) {
    return prisma.appointment.findMany({
      where: { doctorId, startTime: { gte: from, lt: to } },
      include: appointmentInclude,
      orderBy: { startTime: 'asc' },
    });
  },

  // How many BOOKED appointments of a doctor start after "now" (BR-10).
  countUpcomingBookedForDoctor(doctorId, now) {
    return prisma.appointment.count({ where: { doctorId, status: 'BOOKED', startTime: { gt: now } } });
  },

  // How many appointments (any status, any time) a doctor has.
  countForDoctor(doctorId) {
    return prisma.appointment.count({ where: { doctorId } });
  },

  // Same two counts for a service (BR-10).
  countUpcomingBookedForService(serviceId, now) {
    return prisma.appointment.count({ where: { serviceId, status: 'BOOKED', startTime: { gt: now } } });
  },

  countForService(serviceId) {
    return prisma.appointment.count({ where: { serviceId } });
  },

  // Admin list. Every filter is optional: from/to (dates), doctorId, status.
  findAll({ from, to, doctorId, status }) {
    const where = {};
    if (from && to) {
      where.startTime = { gte: from, lt: to };
    }
    if (doctorId) {
      where.doctorId = doctorId;
    }
    if (status) {
      where.status = status;
    }
    return prisma.appointment.findMany({ where, include: appointmentInclude, orderBy: { startTime: 'asc' } });
  },

  create(data, db = prisma) {
    return db.appointment.create({ data, include: appointmentInclude });
  },
};

module.exports = appointmentRepository;
