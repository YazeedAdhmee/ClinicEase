// REPOSITORY PATTERN: the only place that queries the "appointments" table.
// (See userRepository.js for why we use repositories.)
const prisma = require('../config/db');

const appointmentRepository = {
  // BOOKED appointments of one doctor with a start time in [from, to).
  findBookedForDoctorBetween(doctorId, from, to) {
    return prisma.appointment.findMany({
      where: { doctorId, status: 'BOOKED', startTime: { gte: from, lt: to } },
    });
  },
};

module.exports = appointmentRepository;
