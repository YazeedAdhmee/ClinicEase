// Integration tests: doctor schedule and marking COMPLETED / NO_SHOW.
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

let service;
let patient;

beforeEach(async () => {
  await resetDatabase();
  service = await createService('Checkup');
  patient = await createUser({ role: 'PATIENT' });
});
afterAll(() => prisma.$disconnect());

describe('TC-11 doctor schedule', () => {
  test('a doctor sees only their own appointments in the range', async () => {
    const mine = await createDoctor({ services: [service] });
    const other = await createDoctor({ services: [service] });
    const date = dateInDays(2);
    await createAppointment({ patient, doctor: mine.doctor, service, startTime: new Date(`${date}T09:00:00.000Z`) });
    await createAppointment({ patient, doctor: other.doctor, service, startTime: new Date(`${date}T09:30:00.000Z`) });
    await createAppointment({ patient, doctor: mine.doctor, service, startTime: new Date(`${dateInDays(20)}T09:00:00.000Z`) });

    const res = await request(app)
      .get(`/api/doctor/schedule?from=${date}&to=${dateInDays(8)}`)
      .set('Authorization', `Bearer ${tokenFor(mine.user)}`);

    expect(res.status).toBe(200);
    expect(res.body.appointments).toHaveLength(1);
    expect(res.body.appointments[0].patient.fullName).toBe(patient.fullName);
  });
});

describe('PATCH /api/appointments/:id/status', () => {
  test('the assigned doctor marks a started appointment COMPLETED', async () => {
    const { user, doctor } = await createDoctor({ services: [service] });
    const started = new Date(Date.now() - 10 * 60 * 1000);
    const appointment = await createAppointment({ patient, doctor, service, startTime: started });

    const res = await request(app)
      .patch(`/api/appointments/${appointment.id}/status`)
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send({ status: 'COMPLETED' });

    expect(res.status).toBe(200);
    expect(res.body.appointment.status).toBe('COMPLETED');
  });

  test('TC-12 another doctor -> 403', async () => {
    const assigned = await createDoctor({ services: [service] });
    const other = await createDoctor({ services: [service] });
    const started = new Date(Date.now() - 10 * 60 * 1000);
    const appointment = await createAppointment({ patient, doctor: assigned.doctor, service, startTime: started });

    const res = await request(app)
      .patch(`/api/appointments/${appointment.id}/status`)
      .set('Authorization', `Bearer ${tokenFor(other.user)}`)
      .send({ status: 'NO_SHOW' });

    expect(res.status).toBe(403);
  });

  test('before the start time -> 400', async () => {
    const { user, doctor } = await createDoctor({ services: [service] });
    const future = new Date(`${dateInDays(2)}T10:00:00.000Z`);
    const appointment = await createAppointment({ patient, doctor, service, startTime: future });

    const res = await request(app)
      .patch(`/api/appointments/${appointment.id}/status`)
      .set('Authorization', `Bearer ${tokenFor(user)}`)
      .send({ status: 'COMPLETED' });

    expect(res.status).toBe(400);
  });
});
