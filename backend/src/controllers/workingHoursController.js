// Controllers for /api/admin/doctors/:id/working-hours
const workingHoursService = require('../services/workingHoursService');

async function get(req, res) {
  const workingHours = await workingHoursService.getWorkingHours(Number(req.params.id));
  res.json({ workingHours });
}

async function replace(req, res) {
  const workingHours = await workingHoursService.setWorkingHours(Number(req.params.id), req.body.workingHours);
  res.json({ workingHours });
}

module.exports = { get, replace };
