// Integration tests: /api/auth (real app + test database).
const request = require('supertest');
const app = require('../../src/app');
const { prisma, resetDatabase, createUser, tokenFor } = require('./helpers');

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

describe('TC-01 register', () => {
  const body = { fullName: 'Ali Saleh', email: 'ali@test.com', password: 'secret123' };

  test('new email -> 201 with a PATIENT user and no password hash', async () => {
    const res = await request(app).post('/api/auth/register').send(body);

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ email: 'ali@test.com', role: 'PATIENT' });
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  test('same email again -> 409', async () => {
    await request(app).post('/api/auth/register').send(body);
    const res = await request(app).post('/api/auth/register').send({ ...body, email: 'ALI@test.com' });

    expect(res.status).toBe(409);
    expect(res.body.error).toBeDefined();
  });

  test('missing fields or short password -> 400', async () => {
    expect((await request(app).post('/api/auth/register').send({ email: 'x@test.com' })).status).toBe(400);
    expect((await request(app).post('/api/auth/register').send({ ...body, password: '123' })).status).toBe(400);
  });
});

describe('TC-02 login', () => {
  test('correct password -> 200 with token and user', async () => {
    await createUser({ email: 'pat@test.com', password: 'Patient123!' });

    const res = await request(app).post('/api/auth/login').send({ email: 'pat@test.com', password: 'Patient123!' });

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.email).toBe('pat@test.com');
  });

  test('wrong password -> 401', async () => {
    await createUser({ email: 'pat@test.com', password: 'Patient123!' });
    const res = await request(app).post('/api/auth/login').send({ email: 'pat@test.com', password: 'nope' });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/auth/me', () => {
  test('with token -> the logged-in user', async () => {
    const user = await createUser();
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${tokenFor(user)}`);
    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(user.id);
  });

  test('without token -> 401', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
  });
});
