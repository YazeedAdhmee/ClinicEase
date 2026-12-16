// Request validation for the /admin routes (shape of the input only).
const { isNonEmptyString, EMAIL_PATTERN, MIN_PASSWORD_LENGTH } = require('./authValidation');
const { toPositiveInt } = require('./catalogValidation');

// serviceIds is optional; when given it must be an array of positive numbers.
function isValidIdList(value) {
  return value === undefined || (Array.isArray(value) && value.every((id) => toPositiveInt(id) !== null));
}

// POST /api/admin/doctors
function validateDoctorCreate(req, res, next) {
  const { fullName, email, password, specialty, serviceIds } = req.body || {};
  if (![fullName, email, password, specialty].every(isNonEmptyString)) {
    return res.status(400).json({ error: 'fullName, email, password and specialty are required' });
  }
  if (!EMAIL_PATTERN.test(email)) {
    return res.status(400).json({ error: 'Email is not valid' });
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return res.status(400).json({ error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` });
  }
  if (!isValidIdList(serviceIds)) {
    return res.status(400).json({ error: 'serviceIds must be a list of service ids' });
  }
  next();
}

// PUT /api/admin/doctors/:id
function validateDoctorUpdate(req, res, next) {
  const { fullName, specialty, isActive, serviceIds } = req.body || {};
  if (!isNonEmptyString(fullName) || !isNonEmptyString(specialty)) {
    return res.status(400).json({ error: 'fullName and specialty are required' });
  }
  if (isActive !== undefined && typeof isActive !== 'boolean') {
    return res.status(400).json({ error: 'isActive must be true or false' });
  }
  if (!isValidIdList(serviceIds)) {
    return res.status(400).json({ error: 'serviceIds must be a list of service ids' });
  }
  next();
}

// POST and PUT /api/admin/services
function validateService(req, res, next) {
  const { name, description, isActive } = req.body || {};
  if (!isNonEmptyString(name)) {
    return res.status(400).json({ error: 'name is required' });
  }
  if (description !== undefined && description !== null && typeof description !== 'string') {
    return res.status(400).json({ error: 'description must be text' });
  }
  if (isActive !== undefined && typeof isActive !== 'boolean') {
    return res.status(400).json({ error: 'isActive must be true or false' });
  }
  next();
}

// PUT /api/admin/doctors/:id/working-hours  { workingHours: [ { dayOfWeek, startTime, endTime } ] }
// The values inside the list are checked by workingHoursService.
function validateWorkingHours(req, res, next) {
  const { workingHours } = req.body || {};
  if (!Array.isArray(workingHours) || !workingHours.every((row) => row && typeof row === 'object')) {
    return res.status(400).json({ error: 'workingHours must be a list of { dayOfWeek, startTime, endTime }' });
  }
  next();
}

// GET /api/admin/appointments?doctorId=...  (date and status are checked in the service)
function validateAppointmentFilters(req, res, next) {
  const { doctorId } = req.query;
  if (doctorId !== undefined && doctorId !== '' && toPositiveInt(doctorId) === null) {
    return res.status(400).json({ error: 'doctorId must be a positive number' });
  }
  next();
}

module.exports = {
  validateAppointmentFilters,
  validateDoctorCreate,
  validateDoctorUpdate,
  validateService,
  validateWorkingHours,
  isValidIdList,
};
