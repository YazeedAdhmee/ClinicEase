// Unit tests for working hours (repository mocked).
jest.mock('../../src/repositories/doctorRepository', () => ({
  findById: jest.fn(),
  findWorkingHours: jest.fn(),
  replaceWorkingHours: jest.fn(),
}));

const doctorRepository = require('../../src/repositories/doctorRepository');
const { setWorkingHours, findWorkingHoursError } = require('../../src/services/workingHoursService');

beforeEach(() => {
  jest.clearAllMocks();
  doctorRepository.findById.mockResolvedValue({ id: 1 });
  doctorRepository.replaceWorkingHours.mockImplementation(async (id, rows) => rows);
});

describe('findWorkingHoursError', () => {
  test('a valid week has no error', () => {
    expect(findWorkingHoursError([
      { dayOfWeek: 0, startTime: '09:00', endTime: '13:00' },
      { dayOfWeek: 1, startTime: '13:30', endTime: '17:00' },
    ])).toBeNull();
  });

  test.each([
    [[{ dayOfWeek: 7, startTime: '09:00', endTime: '10:00' }], 'day 7 does not exist'],
    [[{ dayOfWeek: 1, startTime: '9am', endTime: '10:00' }], 'wrong time format'],
    [[{ dayOfWeek: 1, startTime: '10:00', endTime: '09:00' }], 'start after end'],
    [[{ dayOfWeek: 1, startTime: '09:15', endTime: '10:00' }], 'not on a half hour'],
    [[
      { dayOfWeek: 1, startTime: '09:00', endTime: '10:00' },
      { dayOfWeek: 1, startTime: '11:00', endTime: '12:00' },
    ], 'same day twice'],
  ])('rejects %j (%s)', (rows) => {
    expect(findWorkingHoursError(rows)).not.toBeNull();
  });
});

describe('setWorkingHours', () => {
  test('replaces the week with only the stored fields', async () => {
    const result = await setWorkingHours(1, [{ dayOfWeek: 2, startTime: '09:00', endTime: '12:00', extra: 'x' }]);
    expect(doctorRepository.replaceWorkingHours).toHaveBeenCalledWith(1, [
      { dayOfWeek: 2, startTime: '09:00', endTime: '12:00' },
    ]);
    expect(result).toHaveLength(1);
  });

  test('an empty list is allowed (the doctor does not work at all)', async () => {
    await setWorkingHours(1, []);
    expect(doctorRepository.replaceWorkingHours).toHaveBeenCalledWith(1, []);
  });

  test('invalid hours -> 400 and nothing saved', async () => {
    await expect(
      setWorkingHours(1, [{ dayOfWeek: 1, startTime: '12:00', endTime: '09:00' }]),
    ).rejects.toMatchObject({ status: 400 });
    expect(doctorRepository.replaceWorkingHours).not.toHaveBeenCalled();
  });

  test('unknown doctor -> 404', async () => {
    doctorRepository.findById.mockResolvedValue(null);
    await expect(setWorkingHours(9, [])).rejects.toMatchObject({ status: 404 });
  });
});
