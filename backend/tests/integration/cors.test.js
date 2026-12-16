// Integration test: CORS header for the deployed frontend (CLIN-23).
// The variable is set BEFORE the app is loaded, because env.js reads it once.
process.env.CORS_ORIGIN = 'https://clinicease-frontend.example.com';

const request = require('supertest');
const app = require('../../src/app');
const { prisma } = require('./helpers');

afterAll(() => prisma.$disconnect());

describe('CORS', () => {
  test('allows the configured frontend origin', async () => {
    const res = await request(app).get('/api/health').set('Origin', 'https://clinicease-frontend.example.com');
    expect(res.status).toBe(200);
    expect(res.headers['access-control-allow-origin']).toBe('https://clinicease-frontend.example.com');
  });

  test('answers the browser pre-flight request (OPTIONS) with the Authorization header allowed', async () => {
    const res = await request(app)
      .options('/api/appointments')
      .set('Origin', 'https://clinicease-frontend.example.com')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'authorization,content-type');
    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-headers']).toMatch(/authorization/i);
  });
});
