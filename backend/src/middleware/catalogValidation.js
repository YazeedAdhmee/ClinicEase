// Request validation for the public catalogue routes.

// Converts text like "12" to the number 12. Returns null if it is not a
// positive whole number.
function toPositiveInt(value) {
  const number = Number(value);
  return Number.isInteger(number) && number > 0 ? number : null;
}

// GET /api/doctors?serviceId=1&specialty=dent
function validateDoctorFilters(req, res, next) {
  const { serviceId, specialty } = req.query;
  if (serviceId !== undefined && toPositiveInt(serviceId) === null) {
    return res.status(400).json({ error: 'serviceId must be a positive number' });
  }
  if (specialty !== undefined && typeof specialty !== 'string') {
    return res.status(400).json({ error: 'specialty must be text' });
  }
  next();
}

// Routes like /api/doctors/:id need a numeric id.
function validateIdParam(req, res, next) {
  if (toPositiveInt(req.params.id) === null) {
    return res.status(400).json({ error: 'id must be a positive number' });
  }
  next();
}

module.exports = { validateDoctorFilters, validateIdParam, toPositiveInt };
