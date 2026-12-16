// Integration tests: public services, doctors and free slots.
const request = require('supertest');
const app = require('../../src/app');
const { prisma, resetDatabase, createService, createDoctor, createUser, createAppointment, dateInDays } = require('./helpers');

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

describe('GET /api/services', () => {
  test('lists only active services', async () => {
    await createService('Checkup');
    const hidden = await createService('Old');
    await prisma.service.update({ where: { id: hidden.id }, data: { isActive: false } });

    const res = await request(app).get('/api/services');

    expect(res.status).toBe(200);
    expect(res.body.services.map((service) => service.name)).toEqual(['Checkup']);
  });
});

describe('TC-04 doctor filter', () => {
  test('filters by service and by specialty', async () => {
    const dental = await createService('Dental');
    const checkup = await createService('Checkup');
    await createDoctor({ services: [dental], specialty: 'Dentistry', fullName: 'Dr. Teeth' });
    await createDoctor({ services: [checkup], specialty: 'Pediatrics', fullName: 'Dr. Kids' });

    const all = await request(app).get('/api/doctors');
    const byService = await request(app).get(`/api/doctors?serviceId=${dental.id}`);
    const bySpecialty = await request(app).get('/api/doctors?specialty=pedia');

    expect(all.body.doctors).toHaveLength(2);
    expect(byService.body.doctors.map((d) => d.fullName)).toEqual(['Dr. Teeth']);
    expect(bySpecialty.body.doctors.map((d) => d.fullName)).toEqual(['Dr. Kids']);
  });

  test('invalid serviceId -> 400', async () => {
    expect((await request(app).get('/api/doctors?serviceId=abc')).status).toBe(400);
  });
});

describe('GET /api/doctors/:id/slots', () => {
  test('returns 30-minute slots and hides booked ones', async () => {
    const service = await createService('Checkup');
    const { doctor } = await createDoctor({ services: [service] });
    const patient = await createUser();
    const date = dateInDays(3);
    await createAppointment({ patient, doctor, service, startTime: new Date(`${date}T10:00:00.000Z`) });

    const res = await request(app).get(`/api/doctors/${doctor.id}/slots?date=${date}`);

    expect(res.status).toBe(200);
    expect(res.body.date).toBe(date);
    expect(res.body.slots).toHaveLength(15); // 09:00–17:00 = 16 slots, one booked
    expect(res.body.slots).not.toContain('10:00');
  });

  test('TC-15 a day without working hours -> no slots', async () => {
    const { doctor } = await createDoctor();
    await prisma.workingHour.deleteMany({ where: { doctorId: doctor.id } });

    const res = await request(app).get(`/api/doctors/${doctor.id}/slots?date=${dateInDays(3)}`);

    expect(res.status).toBe(200);
    expect(res.body.slots).toEqual([]);
  });

  test('bad date -> 400, unknown doctor -> 404', async () => {
    const { doctor } = await createDoctor();
    expect((await request(app).get(`/api/doctors/${doctor.id}/slots?date=tomorrow`)).status).toBe(400);
    expect((await request(app).get(`/api/doctors/99999/slots?date=${dateInDays(3)}`)).status).toBe(404);
  });
});
