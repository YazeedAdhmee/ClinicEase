// Unit tests for admin doctor management (repositories mocked).
jest.mock('../../src/repositories/doctorRepository', () => ({
  findById: jest.fn(),
  createWithUser: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
}));
jest.mock('../../src/repositories/serviceRepository', () => ({ findByIds: jest.fn() }));
jest.mock('../../src/repositories/userRepository', () => ({ findByEmail: jest.fn() }));
jest.mock('../../src/repositories/appointmentRepository', () => ({
  countUpcomingBookedForDoctor: jest.fn(),
  countForDoctor: jest.fn(),
}));

const doctorRepository = require('../../src/repositories/doctorRepository');
const serviceRepository = require('../../src/repositories/serviceRepository');
const userRepository = require('../../src/repositories/userRepository');
const appointmentRepository = require('../../src/repositories/appointmentRepository');
const adminDoctorService = require('../../src/services/adminDoctorService');

const savedDoctor = {
  id: 4,
  userId: 30,
  specialty: 'Cardiology',
  bio: null,
  user: { fullName: 'Dr. New', email: 'new@clinic.test', phone: null, isActive: true },
  services: [{ service: { id: 1, name: 'General Checkup' } }],
};

beforeEach(() => {
  jest.clearAllMocks();
  doctorRepository.findById.mockResolvedValue(savedDoctor);
  serviceRepository.findByIds.mockImplementation(async (ids) => ids.map((id) => ({ id })));
  userRepository.findByEmail.mockResolvedValue(null);
  appointmentRepository.countUpcomingBookedForDoctor.mockResolvedValue(0);
  appointmentRepository.countForDoctor.mockResolvedValue(0);
});

describe('createDoctor', () => {
  const input = {
    fullName: 'Dr. New',
    email: 'New@Clinic.test',
    password: 'Doctor123!',
    specialty: 'Cardiology',
    serviceIds: [1],
  };

  test('creates a DOCTOR account with a hashed password', async () => {
    doctorRepository.createWithUser.mockResolvedValue(savedDoctor);

    const doctor = await adminDoctorService.createDoctor(input);

    const data = doctorRepository.createWithUser.mock.calls[0][0];
    expect(data.email).toBe('new@clinic.test');
    expect(data.passwordHash).not.toBe('Doctor123!');
    expect(data.serviceIds).toEqual([1]);
    expect(doctor.fullName).toBe('Dr. New');
  });

  test('email already used -> 409 (BR-11)', async () => {
    userRepository.findByEmail.mockResolvedValue({ id: 1 });
    await expect(adminDoctorService.createDoctor(input)).rejects.toMatchObject({ status: 409 });
  });

  test('unknown service id -> 400', async () => {
    serviceRepository.findByIds.mockResolvedValue([]);
    await expect(adminDoctorService.createDoctor(input)).rejects.toMatchObject({ status: 400 });
  });
});

describe('updateDoctor', () => {
  test('unknown doctor -> 404', async () => {
    doctorRepository.findById.mockResolvedValue(null);
    await expect(
      adminDoctorService.updateDoctor(99, { fullName: 'X', specialty: 'Y' }),
    ).rejects.toMatchObject({ status: 404 });
  });

  test('can deactivate a doctor', async () => {
    doctorRepository.update.mockResolvedValue(savedDoctor);
    await adminDoctorService.updateDoctor(4, { fullName: 'Dr. New', specialty: 'Cardiology', isActive: false });
    expect(doctorRepository.update.mock.calls[0][1].isActive).toBe(false);
  });
});

describe('deleteDoctor (BR-10)', () => {
  test('doctor with upcoming BOOKED appointments -> 409', async () => {
    appointmentRepository.countUpcomingBookedForDoctor.mockResolvedValue(2);
    await expect(adminDoctorService.deleteDoctor(4)).rejects.toMatchObject({ status: 409 });
    expect(doctorRepository.delete).not.toHaveBeenCalled();
  });

  test('doctor with past appointments -> 409 (history is kept)', async () => {
    appointmentRepository.countForDoctor.mockResolvedValue(5);
    await expect(adminDoctorService.deleteDoctor(4)).rejects.toMatchObject({ status: 409 });
  });

  test('doctor without appointments is deleted', async () => {
    await adminDoctorService.deleteDoctor(4);
    expect(doctorRepository.delete).toHaveBeenCalledWith(savedDoctor);
  });
});
