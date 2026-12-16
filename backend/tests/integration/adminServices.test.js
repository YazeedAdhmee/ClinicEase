// Integration tests: admin manages services.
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

beforeEach(async () => {
  await resetDatabase();
  adminToken = tokenFor(await createUser({ role: 'ADMIN' }));
});
afterAll(() => prisma.$disconnect());

function asAdmin(req) {
  return req.set('Authorization', `Bearer ${adminToken}`);
}

describe('TC-14 service CRUD', () => {
  test('create, list, update, deactivate and delete a service', async () => {
    const created = await asAdmin(request(app).post('/api/admin/services')).send({ name: 'X-Ray', description: 'Imaging' });
    expect(created.status).toBe(201);
    const id = created.body.service.id;

    const list = await asAdmin(request(app).get('/api/admin/services'));
    expect(list.body.services.map((s) => s.name)).toContain('X-Ray');

    const updated = await asAdmin(request(app).put(`/api/admin/services/${id}`)).send({ name: 'X-Ray Scan', isActive: false });
    expect(updated.status).toBe(200);
    expect(updated.body.service).toMatchObject({ name: 'X-Ray Scan', isActive: false });

    // Inactive -> not in the public list.
    const publicList = await request(app).get('/api/services');
    expect(publicList.body.services.map((s) => s.id)).not.toContain(id);

    const deleted = await asAdmin(request(app).delete(`/api/admin/services/${id}`));
    expect(deleted.status).toBe(204);
  });

  test('duplicate name -> 409', async () => {
    await createService('Checkup');
    const res = await asAdmin(request(app).post('/api/admin/services')).send({ name: 'Checkup' });
    expect(res.status).toBe(409);
  });

  test('BR-10 service with upcoming BOOKED appointments -> DELETE 409', async () => {
    const service = await createService('Checkup');
    const { doctor } = await createDoctor({ services: [service] });
    const patient = await createUser();
    await createAppointment({ patient, doctor, service, startTime: new Date(`${dateInDays(3)}T10:00:00.000Z`) });

    const res = await asAdmin(request(app).delete(`/api/admin/services/${service.id}`));

    expect(res.status).toBe(409);
  });
});
