// Unit tests for the doctor marking COMPLETED / NO_SHOW (repositories mocked).
jest.mock('../../src/repositories/appointmentRepository', () => ({
  findById: jest.fn(),
  updateStatus: jest.fn(),
}));
jest.mock('../../src/repositories/doctorRepository', () => ({ findByUserId: jest.fn() }));
jest.mock('../../src/repositories/serviceRepository', () => ({}));

const appointmentRepository = require('../../src/repositories/appointmentRepository');
const doctorRepository = require('../../src/repositories/doctorRepository');
const { updateStatusByDoctor } = require('../../src/services/appointmentService');

const NOW = new Date('2026-03-01T12:00:00.000Z');
const DOCTOR_USER_ID = 20;

function appointment(overrides = {}) {
  return {
    id: 10,
    doctorId: 3,
    status: 'BOOKED',
    startTime: new Date('2026-03-01T10:00:00.000Z'), // already started
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  doctorRepository.findByUserId.mockResolvedValue({ id: 3, userId: DOCTOR_USER_ID });
  appointmentRepository.findById.mockResolvedValue(appointment());
  appointmentRepository.updateStatus.mockImplementation(async (id, status) => ({
    ...appointment({ status }),
    doctor: { id: 3, specialty: 'X', user: { fullName: 'Dr' } },
    service: { id: 1, name: 'S' },
    patient: { id: 5 },
  }));
});

describe('updateStatusByDoctor', () => {
  test.each(['COMPLETED', 'NO_SHOW'])('assigned doctor can set %s after the start time', async (status) => {
    const result = await updateStatusByDoctor(DOCTOR_USER_ID, 10, status, NOW);
    expect(appointmentRepository.updateStatus).toHaveBeenCalledWith(10, status);
    expect(result.status).toBe(status);
  });

  test('another doctor -> 403 (BR-07)', async () => {
    doctorRepository.findByUserId.mockResolvedValue({ id: 4, userId: 21 });
    await expect(updateStatusByDoctor(21, 10, 'COMPLETED', NOW)).rejects.toMatchObject({ status: 403 });
    expect(appointmentRepository.updateStatus).not.toHaveBeenCalled();
  });

  test('before the start time -> 400 (BR-07)', async () => {
    appointmentRepository.findById.mockResolvedValue(
      appointment({ startTime: new Date('2026-03-01T15:00:00.000Z') }),
    );
    await expect(updateStatusByDoctor(DOCTOR_USER_ID, 10, 'COMPLETED', NOW)).rejects.toMatchObject({ status: 400 });
  });

  test('not BOOKED any more -> 400 (BR-06)', async () => {
    appointmentRepository.findById.mockResolvedValue(appointment({ status: 'CANCELLED' }));
    await expect(updateStatusByDoctor(DOCTOR_USER_ID, 10, 'NO_SHOW', NOW)).rejects.toMatchObject({ status: 400 });
  });

  test('status other than COMPLETED / NO_SHOW -> 400', async () => {
    await expect(updateStatusByDoctor(DOCTOR_USER_ID, 10, 'CANCELLED', NOW)).rejects.toMatchObject({ status: 400 });
  });

  test('unknown appointment -> 404', async () => {
    appointmentRepository.findById.mockResolvedValue(null);
    await expect(updateStatusByDoctor(DOCTOR_USER_ID, 10, 'COMPLETED', NOW)).rejects.toMatchObject({ status: 404 });
  });
});
