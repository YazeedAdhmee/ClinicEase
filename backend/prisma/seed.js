// Seed data: fills an empty database with demo accounts and data.
// Run with: npm run db:seed   (it first deletes existing rows).
// BR-09: the first admin account comes from this file.
const bcrypt = require('bcryptjs');
const prisma = require('../src/config/db');

const SALT_ROUNDS = 10;

const services = [
  { name: 'General Checkup', description: 'Routine health examination.' },
  { name: 'Dental Cleaning', description: 'Teeth cleaning and dental check.' },
  { name: 'Child Consultation', description: 'Consultation for children.' },
  { name: 'Skin Consultation', description: 'Examination of skin problems.' },
];

// Sunday (0) to Thursday (4) are working days.
const workDays = [0, 1, 2, 3, 4];

const doctors = [
  {
    fullName: 'Dr. Sara Haddad',
    email: 'doctor1@clinicease.test',
    phone: '0790000001',
    specialty: 'General Medicine',
    bio: 'Family doctor with 10 years of experience.',
    services: ['General Checkup', 'Skin Consultation'],
    hours: { startTime: '09:00', endTime: '13:00' },
  },
  {
    fullName: 'Dr. Omar Khalil',
    email: 'doctor2@clinicease.test',
    phone: '0790000002',
    specialty: 'Dentistry',
    bio: 'Dentist focused on preventive care.',
    services: ['Dental Cleaning'],
    hours: { startTime: '10:00', endTime: '16:00' },
  },
  {
    fullName: 'Dr. Lina Nasser',
    email: 'doctor3@clinicease.test',
    phone: '0790000003',
    specialty: 'Pediatrics',
    bio: 'Pediatrician caring for children of all ages.',
    services: ['Child Consultation', 'General Checkup'],
    hours: { startTime: '13:00', endTime: '17:00' },
  },
];

async function main() {
  // Delete in reverse order of foreign keys.
  await prisma.appointment.deleteMany();
  await prisma.workingHour.deleteMany();
  await prisma.doctorService.deleteMany();
  await prisma.doctor.deleteMany();
  await prisma.service.deleteMany();
  await prisma.user.deleteMany();

  await prisma.user.create({
    data: {
      fullName: 'Clinic Admin',
      email: 'admin@clinicease.test',
      passwordHash: await bcrypt.hash('Admin123!', SALT_ROUNDS),
      role: 'ADMIN',
    },
  });

  await prisma.user.create({
    data: {
      fullName: 'Test Patient',
      email: 'patient@clinicease.test',
      phone: '0791111111',
      passwordHash: await bcrypt.hash('Patient123!', SALT_ROUNDS),
      role: 'PATIENT',
    },
  });

  // Save the created services so doctors can be linked to them by name.
  const serviceIdByName = {};
  for (const service of services) {
    const created = await prisma.service.create({ data: service });
    serviceIdByName[created.name] = created.id;
  }

  const doctorPasswordHash = await bcrypt.hash('Doctor123!', SALT_ROUNDS);
  for (const doctor of doctors) {
    await prisma.user.create({
      data: {
        fullName: doctor.fullName,
        email: doctor.email,
        phone: doctor.phone,
        passwordHash: doctorPasswordHash,
        role: 'DOCTOR',
        doctor: {
          create: {
            specialty: doctor.specialty,
            bio: doctor.bio,
            services: {
              create: doctor.services.map((name) => ({ serviceId: serviceIdByName[name] })),
            },
            workingHours: {
              create: workDays.map((day) => ({ dayOfWeek: day, ...doctor.hours })),
            },
          },
        },
      },
    });
  }

  console.log('Seed finished: 1 admin, 3 doctors, 1 patient, 4 services.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
