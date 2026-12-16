// Unit tests for the doctor schedule (repositories mocked).
jest.mock('../../src/repositories/doctorRepository', () => ({ findByUserId: jest.fn() }));
jest.mock('../../src/repositories/appointmentRepository', () => ({ findForDoctorBetween: jest.fn() }));
jest.mock('../../src/repositories/serviceRepository', () => ({}));

const doctorRepository = require('../../src/repositories/doctorRepository');
const appointmentRepository = require('../../src/repositories/appointmentRepository');
const { getSchedule } = require('../../src/services/doctorScheduleService');

const NOW = new Date('2026-03-01T08:00:00.000Z');

beforeEach(() => {
  jest.clearAllMocks();
  doctorRepository.findByUserId.mockResolvedValue({ id: 3, userId: 20 });
  appointmentRepository.findForDoctorBetween.mockResolvedValue([]);
});

describe('getSchedule', () => {
  test('weekly view: loads the logged-in doctor appointments for the whole range', async () => {
    await getSchedule(20, '2026-03-01', '2026-03-07', NOW);

    expect(doctorRepository.findByUserId).toHaveBeenCalledWith(20);
    const [doctorId, from, to] = appointmentRepository.findForDoctorBetween.mock.calls[0];
    expect(doctorId).toBe(3);
    expect(from.toISOString()).toBe('2026-03-01T00:00:00.000Z');
    expect(to.toISOString()).toBe('2026-03-08T00:00:00.000Z'); // end of 7 March
  });

  test('no dates -> today only', async () => {
    await getSchedule(20, undefined, undefined, NOW);
    const [, from, to] = appointmentRepository.findForDoctorBetween.mock.calls[0];
    expect(from.toISOString()).toBe('2026-03-01T00:00:00.000Z');
    expect(to.toISOString()).toBe('2026-03-02T00:00:00.000Z');
  });

  test('to before from -> 400', async () => {
    await expect(getSchedule(20, '2026-03-05', '2026-03-01', NOW)).rejects.toMatchObject({ status: 400 });
  });

  test('invalid date -> 400', async () => {
    await expect(getSchedule(20, 'monday', undefined, NOW)).rejects.toMatchObject({ status: 400 });
  });

  test('user without a doctor profile -> 404', async () => {
    doctorRepository.findByUserId.mockResolvedValue(null);
    await expect(getSchedule(20, undefined, undefined, NOW)).rejects.toMatchObject({ status: 404 });
  });
});
