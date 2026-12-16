// Unit tests for listing a patient's appointments (repository mocked).
jest.mock('../../src/repositories/appointmentRepository', () => ({ findForPatient: jest.fn() }));

const appointmentRepository = require('../../src/repositories/appointmentRepository');
const { listPatientAppointments } = require('../../src/services/appointmentService');

const NOW = new Date('2026-03-01T08:00:00.000Z');

beforeEach(() => {
  jest.clearAllMocks();
  appointmentRepository.findForPatient.mockResolvedValue([]);
});

describe('listPatientAppointments', () => {
  test('asks only for this patient, upcoming by default', async () => {
    await listPatientAppointments(5, undefined, NOW);
    expect(appointmentRepository.findForPatient).toHaveBeenCalledWith(5, { upcoming: true, now: NOW });
  });

  test('scope=past asks for past appointments', async () => {
    await listPatientAppointments(5, 'past', NOW);
    expect(appointmentRepository.findForPatient).toHaveBeenCalledWith(5, { upcoming: false, now: NOW });
  });

  test('unknown scope -> 400', async () => {
    await expect(listPatientAppointments(5, 'all', NOW)).rejects.toMatchObject({ status: 400 });
  });
});
