// Controller for GET /api/doctors/:id/slots?date=YYYY-MM-DD
const slotService = require('../services/slotService');

async function getSlots(req, res) {
  const slots = await slotService.getFreeSlots(Number(req.params.id), req.query.date);
  res.json({ date: req.query.date, slots });
}

module.exports = { getSlots };
