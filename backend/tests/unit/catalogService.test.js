// Unit tests for the public catalogue (repositories mocked).
jest.mock('../../src/repositories/doctorRepository', () => ({ findActive: jest.fn() }));
jest.mock('../../src/repositories/serviceRepository', () => ({ findAllActive: jest.fn() }));

const doctorRepository = require('../../src/repositories/doctorRepository');
const catalogService = require('../../src/services/catalogService');

describe('catalogService.listDoctors', () => {
  test('passes the filters to the repository', async () => {
    doctorRepository.findActive.mockResolvedValue([]);
    await catalogService.listDoctors({ serviceId: 2, specialty: 'dent' });
    expect(doctorRepository.findActive).toHaveBeenCalledWith({ serviceId: 2, specialty: 'dent' });
  });

  test('returns the public shape and hides inactive services', async () => {
    doctorRepository.findActive.mockResolvedValue([
      {
        id: 1,
        specialty: 'Dentistry',
        bio: 'Bio',
        user: { fullName: 'Dr. Omar', email: 'x@test.com', isActive: true },
        services: [
          { service: { id: 10, name: 'Cleaning', isActive: true } },
          { service: { id: 11, name: 'Old service', isActive: false } },
        ],
      },
    ]);

    const doctors = await catalogService.listDoctors({});

    expect(doctors).toEqual([
      { id: 1, fullName: 'Dr. Omar', specialty: 'Dentistry', bio: 'Bio', services: [{ id: 10, name: 'Cleaning' }] },
    ]);
  });
});
