// Controller for GET /api/doctor/schedule?from=YYYY-MM-DD&to=YYYY-MM-DD
const doctorScheduleService = require('../services/doctorScheduleService');

async function getSchedule(req, res) {
  const appointments = await doctorScheduleService.getSchedule(req.user.id, req.query.from, req.query.to);
  res.json({ appointments });
}

module.exports = { getSchedule };
