// Unit tests for admin service management (repositories mocked).
jest.mock('../../src/repositories/serviceRepository', () => ({
  findById: jest.fn(),
  findByName: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
}));
jest.mock('../../src/repositories/appointmentRepository', () => ({
  countUpcomingBookedForService: jest.fn(),
  countForService: jest.fn(),
}));

const serviceRepository = require('../../src/repositories/serviceRepository');
const appointmentRepository = require('../../src/repositories/appointmentRepository');
const adminServiceService = require('../../src/services/adminServiceService');

beforeEach(() => {
  jest.clearAllMocks();
  serviceRepository.findById.mockResolvedValue({ id: 1, name: 'Checkup' });
  serviceRepository.findByName.mockResolvedValue(null);
  appointmentRepository.countUpcomingBookedForService.mockResolvedValue(0);
  appointmentRepository.countForService.mockResolvedValue(0);
});

describe('adminServiceService', () => {
  test('creates a service with a trimmed name', async () => {
    await adminServiceService.createService({ name: '  X-Ray ', description: '' });
    expect(serviceRepository.create).toHaveBeenCalledWith({ name: 'X-Ray', description: null });
  });

  test('duplicate name -> 409', async () => {
    serviceRepository.findByName.mockResolvedValue({ id: 2, name: 'X-Ray' });
    await expect(adminServiceService.createService({ name: 'X-Ray' })).rejects.toMatchObject({ status: 409 });
  });

  test('update may keep its own name', async () => {
    serviceRepository.findByName.mockResolvedValue({ id: 1, name: 'Checkup' });
    await adminServiceService.updateService(1, { name: 'Checkup', isActive: false });
    expect(serviceRepository.update).toHaveBeenCalledWith(1, { name: 'Checkup', description: null, isActive: false });
  });

  test('delete with upcoming BOOKED appointments -> 409 (BR-10)', async () => {
    appointmentRepository.countUpcomingBookedForService.mockResolvedValue(1);
    await expect(adminServiceService.deleteService(1)).rejects.toMatchObject({ status: 409 });
    expect(serviceRepository.delete).not.toHaveBeenCalled();
  });

  test('delete without appointments works', async () => {
    await adminServiceService.deleteService(1);
    expect(serviceRepository.delete).toHaveBeenCalledWith(1);
  });

  test('unknown service -> 404', async () => {
    serviceRepository.findById.mockResolvedValue(null);
    await expect(adminServiceService.deleteService(9)).rejects.toMatchObject({ status: 404 });
  });
});
