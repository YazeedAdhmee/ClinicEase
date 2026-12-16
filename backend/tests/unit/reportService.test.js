// Unit tests for the attendance report.
jest.mock('../../src/repositories/doctorRepository', () => ({ findAll: jest.fn() }));
jest.mock('../../src/repositories/appointmentRepository', () => ({ findAll: jest.fn() }));

const doctorRepository = require('../../src/repositories/doctorRepository');
const appointmentRepository = require('../../src/repositories/appointmentRepository');
const { buildAttendanceReport, getAttendanceReport } = require('../../src/services/reportService');

const doctors = [
  { id: 1, specialty: 'Dentistry', user: { fullName: 'Dr. A' } },
  { id: 2, specialty: 'Pediatrics', user: { fullName: 'Dr. B' } },
];

describe('TC-17 report counts', () => {
  test('counts each status per doctor and computes the attendance rate', () => {
    const appointments = [
      { doctorId: 1, status: 'COMPLETED' },
      { doctorId: 1, status: 'COMPLETED' },
      { doctorId: 1, status: 'COMPLETED' },
      { doctorId: 1, status: 'NO_SHOW' },
      { doctorId: 1, status: 'CANCELLED' },
      { doctorId: 1, status: 'BOOKED' },
      { doctorId: 2, status: 'CANCELLED' },
    ];

    const report = buildAttendanceReport(doctors, appointments);

    expect(report[0]).toEqual({
      doctorId: 1,
      doctorName: 'Dr. A',
      specialty: 'Dentistry',
      total: 6,
      booked: 1,
      completed: 3,
      noShow: 1,
      cancelled: 1,
      attendanceRate: 75, // 3 of 4 marked appointments
    });
    expect(report[1].total).toBe(1);
    expect(report[1].attendanceRate).toBeNull(); // nothing marked yet
  });

  test('a doctor without appointments has zero counts', () => {
    const report = buildAttendanceReport(doctors, []);
    expect(report[1]).toMatchObject({ total: 0, completed: 0, noShow: 0, attendanceRate: null });
  });
});

describe('getAttendanceReport', () => {
  beforeEach(() => {
    doctorRepository.findAll.mockResolvedValue(doctors);
    appointmentRepository.findAll.mockResolvedValue([]);
  });

  test('loads appointments for the whole range (to day included)', async () => {
    await getAttendanceReport('2026-03-01', '2026-03-31');
    const { from, to } = appointmentRepository.findAll.mock.calls[0][0];
    expect(from.toISOString()).toBe('2026-03-01T00:00:00.000Z');
    expect(to.toISOString()).toBe('2026-04-01T00:00:00.000Z');
  });

  test('missing or wrong dates -> 400', async () => {
    await expect(getAttendanceReport(undefined, '2026-03-31')).rejects.toMatchObject({ status: 400 });
    await expect(getAttendanceReport('2026-03-31', '2026-03-01')).rejects.toMatchObject({ status: 400 });
  });
});
