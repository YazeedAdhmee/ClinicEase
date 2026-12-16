// Request validation for the /appointments routes.
const { toPositiveInt } = require('./catalogValidation');

// POST /api/appointments  { doctorId, serviceId, startTime }
function validateBooking(req, res, next) {
  const { doctorId, serviceId, startTime } = req.body || {};
  if (toPositiveInt(doctorId) === null || toPositiveInt(serviceId) === null) {
    return res.status(400).json({ error: 'doctorId and serviceId must be positive numbers' });
  }
  if (typeof startTime !== 'string' || startTime === '') {
    return res.status(400).json({ error: 'startTime is required' });
  }
  next();
}

// PATCH /api/appointments/:id/reschedule  { startTime }
function validateReschedule(req, res, next) {
  const { startTime } = req.body || {};
  if (typeof startTime !== 'string' || startTime === '') {
    return res.status(400).json({ error: 'startTime is required' });
  }
  next();
}

// PATCH /api/appointments/:id/status  { status }
function validateStatus(req, res, next) {
  const { status } = req.body || {};
  if (typeof status !== 'string' || status === '') {
    return res.status(400).json({ error: 'status is required' });
  }
  next();
}

module.exports = { validateBooking, validateReschedule, validateStatus };
