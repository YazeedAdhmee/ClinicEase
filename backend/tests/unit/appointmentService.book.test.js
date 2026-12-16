// Unit tests for booking (repositories mocked, no database).
jest.mock('../../src/repositories/appointmentRepository', () => ({
  // The fake transaction simply runs the work with a fake "tx" client.
  transaction: jest.fn((work) => work('tx')),
  findBookedForDoctorAt: jest.fn(),
  findBookedForPatientAt: jest.fn(),
  create: jest.fn(),
}));
jest.mock('../../src/repositories/doctorRepository', () => ({
  findById: jest.fn(),
  findWorkingHour: jest.fn(),
}));
jest.mock('../../src/repositories/serviceRepository', () => ({
  findById: jest.fn(),
}));

const appointmentRepository = require('../../src/repositories/appointmentRepository');
const doctorRepository = require('../../src/repositories/doctorRepository');
const serviceRepository = require('../../src/repositories/serviceRepository');
const { bookAppointment } = require('../../src/services/appointmentService');

// Sunday 2026-03-01 08:00 UTC
const NOW = new Date('2026-03-01T08:00:00.000Z');
const PATIENT_ID = 5;
const request = { doctorId: 1, serviceId: 2, startTime: '2026-03-02T10:00:00.000Z' }; // Monday 10:00

beforeEach(() => {
  jest.clearAllMocks();
  doctorRepository.findById.mockResolvedValue({ id: 1, user: { isActive: true }, services: [{ serviceId: 2 }] });
  doctorRepository.findWorkingHour.mockResolvedValue({ startTime: '09:00', endTime: '13:00' });
  serviceRepository.findById.mockResolvedValue({ id: 2, isActive: true });
  appointmentRepository.findBookedForDoctorAt.mockResolvedValue(null);
  appointmentRepository.findBookedForPatientAt.mockResolvedValue(null);
  appointmentRepository.create.mockImplementation(async (data) => ({
    id: 100,
    ...data,
    doctor: { id: 1, specialty: 'Dentistry', user: { fullName: 'Dr. Omar' } },
    service: { id: 2, name: 'Cleaning' },
    patient: { id: PATIENT_ID, fullName: 'Patient' },
  }));
});

describe('bookAppointment', () => {
  test('creates a BOOKED 30-minute appointment inside a transaction', async () => {
    const appointment = await bookAppointment(PATIENT_ID, request, NOW);

    expect(appointment.status).toBe('BOOKED');
    const [data, db] = appointmentRepository.create.mock.calls[0];
    expect(db).toBe('tx'); // created with the transaction client
    expect(data.endTime.toISOString()).toBe('2026-03-02T10:30:00.000Z');
    expect(appointmentRepository.transaction).toHaveBeenCalledTimes(1);
  });

  test('TC-18 double booking rejected: slot already booked -> 409 (BR-01)', async () => {
    appointmentRepository.findBookedForDoctorAt.mockResolvedValue({ id: 1, status: 'BOOKED' });

    await expect(bookAppointment(PATIENT_ID, request, NOW)).rejects.toMatchObject({ status: 409 });
    expect(appointmentRepository.create).not.toHaveBeenCalled();
  });

  test('patient already has an appointment at that time -> 409 (BR-02)', async () => {
    appointmentRepository.findBookedForPatientAt.mockResolvedValue({ id: 2, status: 'BOOKED' });

    await expect(bookAppointment(PATIENT_ID, request, NOW)).rejects.toMatchObject({ status: 409 });
    expect(appointmentRepository.create).not.toHaveBeenCalled();
  });

  test('past time -> 400 (BR-03)', async () => {
    await expect(
      bookAppointment(PATIENT_ID, { ...request, startTime: '2026-03-01T07:00:00.000Z' }, NOW),
    ).rejects.toMatchObject({ status: 400 });
  });

  test('more than 30 days ahead -> 400 (BR-03)', async () => {
    await expect(
      bookAppointment(PATIENT_ID, { ...request, startTime: '2026-04-06T10:00:00.000Z' }, NOW),
    ).rejects.toMatchObject({ status: 400 });
  });

  test('outside working hours -> 400 (BR-03)', async () => {
    await expect(
      bookAppointment(PATIENT_ID, { ...request, startTime: '2026-03-02T13:00:00.000Z' }, NOW),
    ).rejects.toMatchObject({ status: 400 });
  });

  test('not on a 30-minute boundary -> 400 (BR-04)', async () => {
    await expect(
      bookAppointment(PATIENT_ID, { ...request, startTime: '2026-03-02T10:15:00.000Z' }, NOW),
    ).rejects.toMatchObject({ status: 400 });
  });

  test('doctor does not offer the service -> 400', async () => {
    serviceRepository.findById.mockResolvedValue({ id: 3, isActive: true });
    await expect(
      bookAppointment(PATIENT_ID, { ...request, serviceId: 3 }, NOW),
    ).rejects.toMatchObject({ status: 400 });
  });

  test('inactive doctor -> 404', async () => {
    doctorRepository.findById.mockResolvedValue({ id: 1, user: { isActive: false }, services: [] });
    await expect(bookAppointment(PATIENT_ID, request, NOW)).rejects.toMatchObject({ status: 404 });
  });
});
