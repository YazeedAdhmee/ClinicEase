// Integration tests: authentication and role checks on protected routes.
const request = require('supertest');
const app = require('../../src/app');
const { prisma, resetDatabase, createUser, tokenFor } = require('./helpers');

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

const adminRoutes = [
  ['get', '/api/admin/doctors'],
  ['get', '/api/admin/services'],
  ['get', '/api/admin/appointments'],
  ['get', '/api/admin/reports/attendance?from=2026-01-01&to=2026-01-31'],
  ['get', '/api/admin/doctors/1/working-hours'],
];

describe('TC-03 no token 401 / patient on admin 403', () => {
  test.each(adminRoutes)('%s %s without a token -> 401', async (method, url) => {
    const res = await request(app)[method](url);
    expect(res.status).toBe(401);
  });

  test.each(adminRoutes)('%s %s as a PATIENT -> 403', async (method, url) => {
    const patient = await createUser({ role: 'PATIENT' });
    const res = await request(app)[method](url).set('Authorization', `Bearer ${tokenFor(patient)}`);
    expect(res.status).toBe(403);
  });

  test('a forged token -> 401', async () => {
    const res = await request(app).get('/api/admin/doctors').set('Authorization', 'Bearer not-a-real-token');
    expect(res.status).toBe(401);
  });

  test('doctor schedule as a PATIENT -> 403', async () => {
    const patient = await createUser({ role: 'PATIENT' });
    const res = await request(app).get('/api/doctor/schedule').set('Authorization', `Bearer ${tokenFor(patient)}`);
    expect(res.status).toBe(403);
  });
});
