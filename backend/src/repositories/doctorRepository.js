// REPOSITORY PATTERN: the only place that queries doctors and their
// services and working hours. (See userRepository.js for why.)
const prisma = require('../config/db');

// Related data we load with every doctor. We never select the password hash.
const doctorInclude = {
  user: { select: { fullName: true, email: true, phone: true, isActive: true } },
  services: { include: { service: true } },
};

const doctorRepository = {
  // All doctors, active and inactive (admin view).
  findAll() {
    return prisma.doctor.findMany({ include: doctorInclude, orderBy: { id: 'asc' } });
  },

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

  // Creates the user account (role DOCTOR), the doctor profile and the
  // service links in one nested create (Prisma runs it as one transaction).
  async createWithUser({ fullName, email, phone, passwordHash, specialty, bio, serviceIds }) {
    const user = await prisma.user.create({
      data: {
        fullName,
        email,
        phone,
        passwordHash,
        role: 'DOCTOR',
        doctor: {
          create: {
            specialty,
            bio,
            services: { create: serviceIds.map((serviceId) => ({ serviceId })) },
          },
        },
      },
      include: { doctor: true },
    });
    return doctorRepository.findById(user.doctor.id);
  },

  // Updates the user and doctor rows and, if serviceIds is given, replaces
  // the doctor's services. All steps run in one transaction.
  async update(doctor, { fullName, phone, isActive, specialty, bio, serviceIds }) {
    const steps = [
      prisma.user.update({ where: { id: doctor.userId }, data: { fullName, phone, isActive } }),
      prisma.doctor.update({ where: { id: doctor.id }, data: { specialty, bio } }),
    ];
    if (serviceIds) {
      steps.push(prisma.doctorService.deleteMany({ where: { doctorId: doctor.id } }));
      steps.push(prisma.doctorService.createMany({
        data: serviceIds.map((serviceId) => ({ doctorId: doctor.id, serviceId })),
      }));
    }
    await prisma.$transaction(steps);
    return doctorRepository.findById(doctor.id);
  },

  // Deletes the doctor and their user account. Service links and working
  // hours are deleted automatically (onDelete: Cascade in the schema).
  delete(doctor) {
    return prisma.$transaction([
      prisma.doctor.delete({ where: { id: doctor.id } }),
      prisma.user.delete({ where: { id: doctor.userId } }),
    ]);
  },

  // Working hours of a doctor for one weekday (0 = Sunday), or null.
  findWorkingHour(doctorId, dayOfWeek) {
    return prisma.workingHour.findUnique({
      where: { doctorId_dayOfWeek: { doctorId, dayOfWeek } },
    });
  },

  // All working hours of a doctor, Sunday first.
  findWorkingHours(doctorId) {
    return prisma.workingHour.findMany({ where: { doctorId }, orderBy: { dayOfWeek: 'asc' } });
  },

  // Replaces ALL working hours of a doctor in one transaction:
  // delete the old rows, insert the new ones.
  async replaceWorkingHours(doctorId, rows) {
    await prisma.$transaction([
      prisma.workingHour.deleteMany({ where: { doctorId } }),
      prisma.workingHour.createMany({ data: rows.map((row) => ({ ...row, doctorId })) }),
    ]);
    return doctorRepository.findWorkingHours(doctorId);
  },
};

module.exports = doctorRepository;
