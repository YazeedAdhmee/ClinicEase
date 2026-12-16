// Integration tests: booking, listing, cancelling and rescheduling.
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
let doctor;
let patient;
let patientToken;
const DATE = dateInDays(3);
const START = `${DATE}T10:00:00.000Z`;

beforeEach(async () => {
  await resetDatabase();
  service = await createService('Checkup');
  ({ doctor } = await createDoctor({ services: [service] }));
  patient = await createUser({ role: 'PATIENT' });
  patientToken = tokenFor(patient);
});
afterAll(() => prisma.$disconnect());

function book(token, startTime = START) {
  return request(app)
    .post('/api/appointments')
    .set('Authorization', `Bearer ${token}`)
    .send({ doctorId: doctor.id, serviceId: service.id, startTime });
}

describe('TC-06 book', () => {
  test('patient books a free slot -> 201 BOOKED, 30 minutes', async () => {
    const res = await book(patientToken);

    expect(res.status).toBe(201);
    expect(res.body.appointment.status).toBe('BOOKED');
    expect(res.body.appointment.endTime).toBe(`${DATE}T10:30:00.000Z`);
    expect(await prisma.appointment.count()).toBe(1);
  });

  test('same slot by another patient -> 409 (BR-01)', async () => {
    await book(patientToken);
    const other = await createUser({ role: 'PATIENT' });

    const res = await book(tokenFor(other));

    expect(res.status).toBe(409);
    expect(await prisma.appointment.count()).toBe(1);
  });

  test('time in the past -> 400', async () => {
    const res = await book(patientToken, `${dateInDays(-1)}T10:00:00.000Z`);
    expect(res.status).toBe(400);
  });

  test('a DOCTOR cannot book -> 403', async () => {
    const res = await book(tokenFor((await createDoctor()).user));
    expect(res.status).toBe(403);
  });
});

describe('TC-07 own appointments only', () => {
  test('a patient sees only their own appointments', async () => {
    const other = await createUser({ role: 'PATIENT' });
    await createAppointment({ patient, doctor, service, startTime: new Date(START) });
    await createAppointment({ patient: other, doctor, service, startTime: new Date(`${DATE}T11:00:00.000Z`) });

    const res = await request(app)
      .get('/api/appointments/me?scope=upcoming')
      .set('Authorization', `Bearer ${patientToken}`);

    expect(res.status).toBe(200);
    expect(res.body.appointments).toHaveLength(1);
    expect(res.body.appointments[0].patient.id).toBe(patient.id);
  });

  test('past scope lists past appointments', async () => {
    await createAppointment({ patient, doctor, service, startTime: new Date(`${dateInDays(-2)}T10:00:00.000Z`) });
    const res = await request(app).get('/api/appointments/me?scope=past').set('Authorization', `Bearer ${patientToken}`);
    expect(res.body.appointments).toHaveLength(1);
  });
});

describe('PATCH /api/appointments/:id/cancel (TC-08 2-hour rule)', () => {
  test('more than 2 hours before -> CANCELLED', async () => {
    const appointment = await createAppointment({ patient, doctor, service, startTime: new Date(START) });

    const res = await request(app)
      .patch(`/api/appointments/${appointment.id}/cancel`)
      .set('Authorization', `Bearer ${patientToken}`);

    expect(res.status).toBe(200);
    expect(res.body.appointment.status).toBe('CANCELLED');
  });

  test('less than 2 hours before -> 400 for the patient, 200 for the admin', async () => {
    const soon = new Date(Date.now() + 60 * 60 * 1000);
    const appointment = await createAppointment({ patient, doctor, service, startTime: soon });
    const admin = await createUser({ role: 'ADMIN' });

    const asPatient = await request(app)
      .patch(`/api/appointments/${appointment.id}/cancel`)
      .set('Authorization', `Bearer ${patientToken}`);
    const asAdmin = await request(app)
      .patch(`/api/appointments/${appointment.id}/cancel`)
      .set('Authorization', `Bearer ${tokenFor(admin)}`);

    expect(asPatient.status).toBe(400);
    expect(asAdmin.status).toBe(200);
  });

  test("cancelling another patient's appointment -> 403", async () => {
    const other = await createUser({ role: 'PATIENT' });
    const appointment = await createAppointment({ patient: other, doctor, service, startTime: new Date(START) });

    const res = await request(app)
      .patch(`/api/appointments/${appointment.id}/cancel`)
      .set('Authorization', `Bearer ${patientToken}`);

    expect(res.status).toBe(403);
  });
});

describe('TC-09 reschedule', () => {
  test('moves the appointment to a new free time, still BOOKED', async () => {
    const appointment = await createAppointment({ patient, doctor, service, startTime: new Date(START) });
    const newStart = `${dateInDays(4)}T14:30:00.000Z`;

    const res = await request(app)
      .patch(`/api/appointments/${appointment.id}/reschedule`)
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ startTime: newStart });

    expect(res.status).toBe(200);
    expect(res.body.appointment.startTime).toBe(newStart);
    expect(res.body.appointment.status).toBe('BOOKED');
  });

  test('to a time that is already booked -> 409', async () => {
    const appointment = await createAppointment({ patient, doctor, service, startTime: new Date(START) });
    const other = await createUser({ role: 'PATIENT' });
    const taken = `${DATE}T11:00:00.000Z`;
    await createAppointment({ patient: other, doctor, service, startTime: new Date(taken) });

    const res = await request(app)
      .patch(`/api/appointments/${appointment.id}/reschedule`)
      .set('Authorization', `Bearer ${patientToken}`)
      .send({ startTime: taken });

    expect(res.status).toBe(409);
  });
});
