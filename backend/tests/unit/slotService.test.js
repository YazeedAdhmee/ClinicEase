// Unit tests for slot generation and free slots (repositories mocked).
jest.mock('../../src/repositories/doctorRepository', () => ({
  findById: jest.fn(),
  findWorkingHour: jest.fn(),
}));
jest.mock('../../src/repositories/appointmentRepository', () => ({
  findBookedForDoctorBetween: jest.fn(),
}));

const doctorRepository = require('../../src/repositories/doctorRepository');
const appointmentRepository = require('../../src/repositories/appointmentRepository');
const { generateSlots, getFreeSlots } = require('../../src/services/slotService');

// A fixed "now" so the tests give the same result every day:
// Sunday 2026-03-01 08:00 UTC.
const NOW = new Date('2026-03-01T08:00:00.000Z');
const activeDoctor = { id: 1, user: { isActive: true } };

beforeEach(() => {
  jest.clearAllMocks();
});

describe('TC-05 slot generation', () => {
  test('cuts working hours into 30-minute slots', () => {
    expect(generateSlots('09:00', '11:00')).toEqual(['09:00', '09:30', '10:00', '10:30']);
  });

  test('a slot must end before the working hours end', () => {
    expect(generateSlots('09:00', '10:15')).toEqual(['09:00', '09:30']);
  });

  test('free slots exclude booked times and past times', async () => {
    doctorRepository.findById.mockResolvedValue(activeDoctor);
    doctorRepository.findWorkingHour.mockResolvedValue({ startTime: '07:00', endTime: '10:00' });
    appointmentRepository.findBookedForDoctorBetween.mockResolvedValue([
      { startTime: new Date('2026-03-01T09:00:00.000Z') },
    ]);

    const slots = await getFreeSlots(1, '2026-03-01', NOW);

    // 07:00, 07:30 and 08:00 are not in the future; 09:00 is booked.
    expect(slots).toEqual(['08:30', '09:30']);
    // 2026-03-01 is a Sunday -> day 0
    expect(doctorRepository.findWorkingHour).toHaveBeenCalledWith(1, 0);
  });

  test('no slots more than 30 days ahead (BR-03)', async () => {
    doctorRepository.findById.mockResolvedValue(activeDoctor);
    doctorRepository.findWorkingHour.mockResolvedValue({ startTime: '09:00', endTime: '10:00' });
    appointmentRepository.findBookedForDoctorBetween.mockResolvedValue([]);

    expect(await getFreeSlots(1, '2026-04-15', NOW)).toEqual([]);
  });
});

describe('TC-15 no working hours -> no slots', () => {
  test('returns an empty list when the doctor does not work that day', async () => {
    doctorRepository.findById.mockResolvedValue(activeDoctor);
    doctorRepository.findWorkingHour.mockResolvedValue(null);

    expect(await getFreeSlots(1, '2026-03-06', NOW)).toEqual([]);
    expect(appointmentRepository.findBookedForDoctorBetween).not.toHaveBeenCalled();
  });
});

describe('getFreeSlots input checks', () => {
  test('invalid date -> 400', async () => {
    await expect(getFreeSlots(1, '2026-02-30', NOW)).rejects.toMatchObject({ status: 400 });
    await expect(getFreeSlots(1, undefined, NOW)).rejects.toMatchObject({ status: 400 });
  });

  test('unknown or inactive doctor -> 404', async () => {
    doctorRepository.findById.mockResolvedValue(null);
    await expect(getFreeSlots(99, '2026-03-02', NOW)).rejects.toMatchObject({ status: 404 });

    doctorRepository.findById.mockResolvedValue({ id: 2, user: { isActive: false } });
    await expect(getFreeSlots(2, '2026-03-02', NOW)).rejects.toMatchObject({ status: 404 });
  });
});
