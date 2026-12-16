// Attendance report per doctor for a date range (admin).
const doctorRepository = require('../repositories/doctorRepository');
const appointmentRepository = require('../repositories/appointmentRepository');
const HttpError = require('../utils/httpError');
const { parseDate, addDays } = require('../utils/time');

// Pure function (no database): counts the appointments of each doctor.
// attendanceRate = completed / (completed + noShow) in %, or null when
// no appointment was marked yet.
function buildAttendanceReport(doctors, appointments) {
  return doctors.map((doctor) => {
    const own = appointments.filter((appointment) => appointment.doctorId === doctor.id);
    const count = (status) => own.filter((appointment) => appointment.status === status).length;

    const completed = count('COMPLETED');
    const noShow = count('NO_SHOW');
    const marked = completed + noShow;

    return {
      doctorId: doctor.id,
      doctorName: doctor.user.fullName,
      specialty: doctor.specialty,
      total: own.length,
      booked: count('BOOKED'),
      completed,
      noShow,
      cancelled: count('CANCELLED'),
      attendanceRate: marked === 0 ? null : Math.round((completed / marked) * 100),
    };
  });
}

// GET /admin/reports/attendance?from=YYYY-MM-DD&to=YYYY-MM-DD (both days included)
async function getAttendanceReport(fromText, toText) {
  const from = parseDate(fromText);
  const to = parseDate(toText);
  if (!from || !to) {
    throw new HttpError(400, 'from and to are required, in the format YYYY-MM-DD');
  }
  if (to < from) {
    throw new HttpError(400, 'to must not be before from');
  }

  const doctors = await doctorRepository.findAll();
  const appointments = await appointmentRepository.findAll({ from, to: addDays(to, 1) });
  return {
    from: fromText,
    to: toText,
    doctors: buildAttendanceReport(doctors, appointments),
  };
}

module.exports = { buildAttendanceReport, getAttendanceReport };
