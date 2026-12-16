// Integration tests: Swagger UI and the OpenAPI document (CLIN-24).
const fs = require('fs');
const path = require('path');
const YAML = require('yaml');
const request = require('supertest');
const app = require('../../src/app');
const { prisma } = require('./helpers');

afterAll(() => prisma.$disconnect());

const openApi = YAML.parse(fs.readFileSync(path.join(__dirname, '../../src/docs/openapi.yaml'), 'utf8'));

describe('API documentation', () => {
  test('Swagger UI page is served at /api/docs', async () => {
    const res = await request(app).get('/api/docs/');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/html/);
  });

  // Every endpoint of the API (CLAUDE.md section 9) must be documented.
  test.each([
    ['post', '/auth/register'],
    ['post', '/auth/login'],
    ['get', '/auth/me'],
    ['get', '/services'],
    ['get', '/doctors'],
    ['get', '/doctors/{id}/slots'],
    ['post', '/appointments'],
    ['get', '/appointments/me'],
    ['patch', '/appointments/{id}/cancel'],
    ['patch', '/appointments/{id}/reschedule'],
    ['patch', '/appointments/{id}/status'],
    ['get', '/doctor/schedule'],
    ['get', '/admin/doctors'],
    ['post', '/admin/doctors'],
    ['put', '/admin/doctors/{id}'],
    ['delete', '/admin/doctors/{id}'],
    ['get', '/admin/doctors/{id}/working-hours'],
    ['put', '/admin/doctors/{id}/working-hours'],
    ['get', '/admin/services'],
    ['post', '/admin/services'],
    ['put', '/admin/services/{id}'],
    ['delete', '/admin/services/{id}'],
    ['get', '/admin/appointments'],
    ['get', '/admin/reports/attendance'],
  ])('%s %s is documented', (method, url) => {
    expect(openApi.paths[url][method]).toBeDefined();
  });
});
