// REPOSITORY PATTERN: the only place that queries doctors and their
// services and working hours. (See userRepository.js for why.)
const prisma = require('../config/db');

// Related data we load with every doctor. We never select the password hash.
const doctorInclude = {
  user: { select: { fullName: true, email: true, phone: true, isActive: true } },
  services: { include: { service: true } },
};

const doctorRepository = {
  // Active doctors, optionally only those offering a service
  // and/or whose specialty contains the given text.
  findActive({ serviceId, specialty }) {
    const where = { user: { isActive: true } };
    if (serviceId) {
      where.services = { some: { serviceId } };
    }
    if (specialty) {
      where.specialty = { contains: specialty, mode: 'insensitive' };
    }
    return prisma.doctor.findMany({ where, include: doctorInclude, orderBy: { id: 'asc' } });
  },

  findById(id) {
    return prisma.doctor.findUnique({ where: { id }, include: doctorInclude });
  },

  // The doctor profile of a logged-in DOCTOR user.
  findByUserId(userId) {
    return prisma.doctor.findUnique({ where: { userId }, include: doctorInclude });
  },

  // Working hours of a doctor for one weekday (0 = Sunday), or null.
  findWorkingHour(doctorId, dayOfWeek) {
    return prisma.workingHour.findUnique({
      where: { doctorId_dayOfWeek: { doctorId, dayOfWeek } },
    });
  },
};

module.exports = doctorRepository;
