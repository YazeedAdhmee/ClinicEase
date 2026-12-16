// Controller for GET /api/admin/reports/attendance
const reportService = require('../services/reportService');

async function attendance(req, res) {
  const report = await reportService.getAttendanceReport(req.query.from, req.query.to);
  res.json(report);
}

module.exports = { attendance };
