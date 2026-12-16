// Unit tests for cancelling (repository mocked).
jest.mock('../../src/repositories/appointmentRepository', () => ({
  findById: jest.fn(),
  updateStatus: jest.fn(),
}));

const appointmentRepository = require('../../src/repositories/appointmentRepository');
const { cancelAppointment, canPatientChange } = require('../../src/services/appointmentService');

const NOW = new Date('2026-03-01T08:00:00.000Z');
const patient = { id: 5, role: 'PATIENT' };
const admin = { id: 1, role: 'ADMIN' };

// An appointment that starts the given number of minutes after NOW.
function appointmentIn(minutes, overrides = {}) {
  return {
    id: 10,
    patientId: 5,
    status: 'BOOKED',
    startTime: new Date(NOW.getTime() + minutes * 60 * 1000),
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  appointmentRepository.updateStatus.mockImplementation(async (id, status) => ({
    ...appointmentIn(180),
    status,
    doctor: { id: 1, specialty: 'X', user: { fullName: 'Dr' } },
    service: { id: 1, name: 'S' },
    patient: { id: 5 },
  }));
});

describe('TC-08 2-hour cancel rule', () => {
  test('3 hours before -> allowed', () => {
    expect(canPatientChange(appointmentIn(180).startTime, NOW)).toBe(true);
  });

  test('exactly 2 hours before -> allowed', () => {
    expect(canPatientChange(appointmentIn(120).startTime, NOW)).toBe(true);
  });

  test('1 hour 59 minutes before -> not allowed', () => {
    expect(canPatientChange(appointmentIn(119).startTime, NOW)).toBe(false);
  });

  test('patient cancelling less than 2 hours before -> 400', async () => {
    appointmentRepository.findById.mockResolvedValue(appointmentIn(60));
    await expect(cancelAppointment(patient, 10, NOW)).rejects.toMatchObject({ status: 400 });
    expect(appointmentRepository.updateStatus).not.toHaveBeenCalled();
  });

  test('patient cancelling 3 hours before -> CANCELLED', async () => {
    appointmentRepository.findById.mockResolvedValue(appointmentIn(180));
    const result = await cancelAppointment(patient, 10, NOW);
    expect(appointmentRepository.updateStatus).toHaveBeenCalledWith(10, 'CANCELLED');
    expect(result.status).toBe('CANCELLED');
  });

  test('admin may cancel 1 hour before (BR-05)', async () => {
    appointmentRepository.findById.mockResolvedValue(appointmentIn(60));
    await cancelAppointment(admin, 10, NOW);
    expect(appointmentRepository.updateStatus).toHaveBeenCalledWith(10, 'CANCELLED');
  });
});

describe('cancelAppointment other rules', () => {
  test("patient cancelling someone else's appointment -> 403", async () => {
    appointmentRepository.findById.mockResolvedValue(appointmentIn(180, { patientId: 99 }));
    await expect(cancelAppointment(patient, 10, NOW)).rejects.toMatchObject({ status: 403 });
  });

  test('already cancelled -> 400 (BR-06)', async () => {
    appointmentRepository.findById.mockResolvedValue(appointmentIn(180, { status: 'CANCELLED' }));
    await expect(cancelAppointment(patient, 10, NOW)).rejects.toMatchObject({ status: 400 });
  });

  test('admin cannot cancel after the start time', async () => {
    appointmentRepository.findById.mockResolvedValue(appointmentIn(-10));
    await expect(cancelAppointment(admin, 10, NOW)).rejects.toMatchObject({ status: 400 });
  });

  test('unknown appointment -> 404', async () => {
    appointmentRepository.findById.mockResolvedValue(null);
    await expect(cancelAppointment(patient, 10, NOW)).rejects.toMatchObject({ status: 404 });
  });
});
