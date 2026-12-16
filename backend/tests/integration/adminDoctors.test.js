// Integration tests: admin manages doctors and working hours.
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

beforeEach(async () => {
  await resetDatabase();
  adminToken = tokenFor(await createUser({ role: 'ADMIN' }));
  service = await createService('Checkup');
});
afterAll(() => prisma.$disconnect());

function asAdmin(req) {
  return req.set('Authorization', `Bearer ${adminToken}`);
}

describe('TC-13 doctor CRUD', () => {
  test('create, list, update, deactivate and delete a doctor', async () => {
    const created = await asAdmin(request(app).post('/api/admin/doctors')).send({
      fullName: 'Dr. New',
      email: 'new.doctor@test.com',
      password: 'Doctor123!',
      specialty: 'Cardiology',
      serviceIds: [service.id],
    });
    expect(created.status).toBe(201);
    const id = created.body.doctor.id;

    // The new doctor can log in (BR-09: admins create doctor accounts).
    const login = await request(app).post('/api/auth/login').send({ email: 'new.doctor@test.com', password: 'Doctor123!' });
    expect(login.body.user.role).toBe('DOCTOR');

    const list = await asAdmin(request(app).get('/api/admin/doctors'));
    expect(list.body.doctors.map((d) => d.id)).toContain(id);

    const updated = await asAdmin(request(app).put(`/api/admin/doctors/${id}`)).send({
      fullName: 'Dr. Renamed',
      specialty: 'Cardiology',
      isActive: false,
    });
    expect(updated.status).toBe(200);
    expect(updated.body.doctor).toMatchObject({ fullName: 'Dr. Renamed', isActive: false });

    // Inactive doctors are hidden from the public list.
    const publicList = await request(app).get('/api/doctors');
    expect(publicList.body.doctors.map((d) => d.id)).not.toContain(id);

    const deleted = await asAdmin(request(app).delete(`/api/admin/doctors/${id}`));
    expect(deleted.status).toBe(204);
  });

  test('duplicate email -> 409, missing fields -> 400', async () => {
    const existing = await createUser({ email: 'taken@test.com' });
    const duplicate = await asAdmin(request(app).post('/api/admin/doctors')).send({
      fullName: 'Dr. X', email: existing.email, password: 'Doctor123!', specialty: 'X',
    });
    const missing = await asAdmin(request(app).post('/api/admin/doctors')).send({ fullName: 'Dr. X' });

    expect(duplicate.status).toBe(409);
    expect(missing.status).toBe(400);
  });

  test('BR-10 doctor with upcoming BOOKED appointments -> DELETE 409', async () => {
    const { doctor } = await createDoctor({ services: [service] });
    const patient = await createUser();
    await createAppointment({ patient, doctor, service, startTime: new Date(`${dateInDays(3)}T10:00:00.000Z`) });

    const res = await asAdmin(request(app).delete(`/api/admin/doctors/${doctor.id}`));

    expect(res.status).toBe(409);
    expect(await prisma.doctor.count()).toBe(1);
  });

  test('unknown doctor -> 404', async () => {
    const res = await asAdmin(request(app).put('/api/admin/doctors/99999')).send({ fullName: 'X', specialty: 'Y' });
    expect(res.status).toBe(404);
  });
});

describe('working hours', () => {
  test('PUT replaces the week and GET returns it', async () => {
    const { doctor } = await createDoctor();
    const week = [
      { dayOfWeek: 1, startTime: '08:00', endTime: '12:00' },
      { dayOfWeek: 3, startTime: '13:00', endTime: '16:30' },
    ];

    const put = await asAdmin(request(app).put(`/api/admin/doctors/${doctor.id}/working-hours`)).send({ workingHours: week });
    const get = await asAdmin(request(app).get(`/api/admin/doctors/${doctor.id}/working-hours`));

    expect(put.status).toBe(200);
    expect(get.body.workingHours).toEqual(week);
  });

  test('start after end -> 400', async () => {
    const { doctor } = await createDoctor();
    const res = await asAdmin(request(app).put(`/api/admin/doctors/${doctor.id}/working-hours`)).send({
      workingHours: [{ dayOfWeek: 1, startTime: '12:00', endTime: '08:00' }],
    });
    expect(res.status).toBe(400);
  });
});
