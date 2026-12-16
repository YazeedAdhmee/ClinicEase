// Unit tests for rescheduling (repositories mocked).
jest.mock('../../src/repositories/appointmentRepository', () => ({
  transaction: jest.fn((work) => work('tx')),
  findById: jest.fn(),
  findBookedForDoctorAt: jest.fn(),
  findBookedForPatientAt: jest.fn(),
  updateTime: jest.fn(),
}));
jest.mock('../../src/repositories/doctorRepository', () => ({ findWorkingHour: jest.fn() }));
jest.mock('../../src/repositories/serviceRepository', () => ({}));

const appointmentRepository = require('../../src/repositories/appointmentRepository');
const doctorRepository = require('../../src/repositories/doctorRepository');
const { rescheduleAppointment } = require('../../src/services/appointmentService');

// Sunday 2026-03-01 08:00 UTC
const NOW = new Date('2026-03-01T08:00:00.000Z');
const patient = { id: 5, role: 'PATIENT' };
const NEW_TIME = '2026-03-03T11:00:00.000Z'; // Tuesday 11:00

function bookedAppointment(overrides = {}) {
  return {
    id: 10,
    patientId: 5,
    doctorId: 1,
    status: 'BOOKED',
    startTime: new Date('2026-03-02T10:00:00.000Z'),
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  appointmentRepository.findById.mockResolvedValue(bookedAppointment());
  doctorRepository.findWorkingHour.mockResolvedValue({ startTime: '09:00', endTime: '13:00' });
  appointmentRepository.findBookedForDoctorAt.mockResolvedValue(null);
  appointmentRepository.findBookedForPatientAt.mockResolvedValue(null);
  appointmentRepository.updateTime.mockImplementation(async (id, startTime, endTime) => ({
    ...bookedAppointment({ startTime, endTime }),
    doctor: { id: 1, specialty: 'X', user: { fullName: 'Dr' } },
    service: { id: 1, name: 'S' },
    patient: { id: 5 },
  }));
});

describe('rescheduleAppointment', () => {
  test('moves the appointment to the new time, still BOOKED (BR-06)', async () => {
    const result = await rescheduleAppointment(patient, 10, NEW_TIME, NOW);

    const [id, start, end, db] = appointmentRepository.updateTime.mock.calls[0];
    expect(id).toBe(10);
    expect(start.toISOString()).toBe(NEW_TIME);
    expect(end.toISOString()).toBe('2026-03-03T11:30:00.000Z');
    expect(db).toBe('tx');
    expect(result.status).toBe('BOOKED');
  });

  test('new slot already booked -> 409', async () => {
    appointmentRepository.findBookedForDoctorAt.mockResolvedValue({ id: 99 });
    await expect(rescheduleAppointment(patient, 10, NEW_TIME, NOW)).rejects.toMatchObject({ status: 409 });
    expect(appointmentRepository.updateTime).not.toHaveBeenCalled();
  });

  test('less than 2 hours before the current start -> 400 (BR-05)', async () => {
    appointmentRepository.findById.mockResolvedValue(
      bookedAppointment({ startTime: new Date('2026-03-01T09:00:00.000Z') }),
    );
    await expect(rescheduleAppointment(patient, 10, NEW_TIME, NOW)).rejects.toMatchObject({ status: 400 });
  });

  test("someone else's appointment -> 403", async () => {
    appointmentRepository.findById.mockResolvedValue(bookedAppointment({ patientId: 77 }));
    await expect(rescheduleAppointment(patient, 10, NEW_TIME, NOW)).rejects.toMatchObject({ status: 403 });
  });

  test('cancelled appointment -> 400', async () => {
    appointmentRepository.findById.mockResolvedValue(bookedAppointment({ status: 'CANCELLED' }));
    await expect(rescheduleAppointment(patient, 10, NEW_TIME, NOW)).rejects.toMatchObject({ status: 400 });
  });

  test('new time outside working hours -> 400', async () => {
    await expect(
      rescheduleAppointment(patient, 10, '2026-03-03T15:00:00.000Z', NOW),
    ).rejects.toMatchObject({ status: 400 });
  });
});
