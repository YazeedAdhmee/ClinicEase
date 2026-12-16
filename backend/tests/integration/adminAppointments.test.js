// Integration tests: admin appointment list with filters, and the report.
const request = require('supertest');
const app = require('../../src/app');
const {
  prisma,
  resetDatabase,
  createUser,
  createService,
  createDoctor,
  createAppointment,
  tokenFor,
  dateInDays,
} = require('./helpers');

let adminToken;
let service;
let first;
let second;
let patient;

beforeEach(async () => {
  await resetDatabase();
  adminToken = tokenFor(await createUser({ role: 'ADMIN' }));
  service = await createService('Checkup');
  first = await createDoctor({ services: [service], fullName: 'Dr. First' });
  second = await createDoctor({ services: [service], fullName: 'Dr. Second' });
  patient = await createUser();
});
afterAll(() => prisma.$disconnect());

function asAdmin(req) {
  return req.set('Authorization', `Bearer ${adminToken}`);
}

describe('TC-16 admin filter', () => {
  test('filters by date, doctor and status', async () => {
    const day1 = dateInDays(2);
    const day2 = dateInDays(3);
    await createAppointment({ patient, doctor: first.doctor, service, startTime: new Date(`${day1}T09:00:00.000Z`) });
    await createAppointment({ patient, doctor: second.doctor, service, startTime: new Date(`${day1}T10:00:00.000Z`) });
    await createAppointment({
      patient, doctor: first.doctor, service, startTime: new Date(`${day2}T09:00:00.000Z`), status: 'CANCELLED',
    });

    const all = await asAdmin(request(app).get('/api/admin/appointments'));
    const byDate = await asAdmin(request(app).get(`/api/admin/appointments?date=${day1}`));
    const byDoctor = await asAdmin(request(app).get(`/api/admin/appointments?doctorId=${first.doctor.id}`));
    const byStatus = await asAdmin(request(app).get('/api/admin/appointments?status=CANCELLED'));
    const combined = await asAdmin(
      request(app).get(`/api/admin/appointments?date=${day1}&doctorId=${second.doctor.id}&status=BOOKED`),
    );

    expect(all.body.appointments).toHaveLength(3);
    expect(byDate.body.appointments).toHaveLength(2);
    expect(byDoctor.body.appointments).toHaveLength(2);
    expect(byStatus.body.appointments).toHaveLength(1);
    expect(combined.body.appointments).toHaveLength(1);
    expect(combined.body.appointments[0].doctor.fullName).toBe('Dr. Second');
  });

  test('invalid status -> 400', async () => {
    const res = await asAdmin(request(app).get('/api/admin/appointments?status=DONE'));
    expect(res.status).toBe(400);
  });
});

describe('GET /api/admin/reports/attendance', () => {
  test('counts per doctor in the range', async () => {
    const past = dateInDays(-3);
    await createAppointment({
      patient, doctor: first.doctor, service, startTime: new Date(`${past}T09:00:00.000Z`), status: 'COMPLETED',
    });
    await createAppointment({
      patient, doctor: first.doctor, service, startTime: new Date(`${past}T09:30:00.000Z`), status: 'NO_SHOW',
    });

    const res = await asAdmin(request(app).get(`/api/admin/reports/attendance?from=${dateInDays(-7)}&to=${dateInDays(0)}`));

    expect(res.status).toBe(200);
    const row = res.body.doctors.find((d) => d.doctorId === first.doctor.id);
    expect(row).toMatchObject({ total: 2, completed: 1, noShow: 1, attendanceRate: 50 });
  });

  test('missing dates -> 400', async () => {
    const res = await asAdmin(request(app).get('/api/admin/reports/attendance'));
    expect(res.status).toBe(400);
  });
});
