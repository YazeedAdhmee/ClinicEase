// Unit tests for the admin appointment list (repository mocked).
jest.mock('../../src/repositories/appointmentRepository', () => ({ findAll: jest.fn() }));
jest.mock('../../src/repositories/doctorRepository', () => ({}));
jest.mock('../../src/repositories/serviceRepository', () => ({}));

const appointmentRepository = require('../../src/repositories/appointmentRepository');
const { listAppointments } = require('../../src/services/adminAppointmentService');

beforeEach(() => {
  jest.clearAllMocks();
  appointmentRepository.findAll.mockResolvedValue([]);
});

describe('listAppointments', () => {
  test('no filters -> all appointments', async () => {
    await listAppointments({});
    expect(appointmentRepository.findAll).toHaveBeenCalledWith({ doctorId: undefined, status: undefined });
  });

  test('date filter becomes a one-day range; doctor and status are passed on', async () => {
    await listAppointments({ date: '2026-03-02', doctorId: 2, status: 'BOOKED' });

    const filters = appointmentRepository.findAll.mock.calls[0][0];
    expect(filters.from.toISOString()).toBe('2026-03-02T00:00:00.000Z');
    expect(filters.to.toISOString()).toBe('2026-03-03T00:00:00.000Z');
    expect(filters.doctorId).toBe(2);
    expect(filters.status).toBe('BOOKED');
  });

  test('invalid status -> 400', async () => {
    await expect(listAppointments({ status: 'DONE' })).rejects.toMatchObject({ status: 400 });
  });

  test('invalid date -> 400', async () => {
    await expect(listAppointments({ date: '02/03/2026' })).rejects.toMatchObject({ status: 400 });
  });
});
