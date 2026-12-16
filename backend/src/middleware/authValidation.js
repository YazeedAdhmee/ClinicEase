// Request validation for the /auth routes.
// It only checks the shape of the input; business rules live in the services.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim() !== '';
}

function validateRegister(req, res, next) {
  const { fullName, email, password, phone } = req.body || {};

  if (!isNonEmptyString(fullName) || !isNonEmptyString(email) || !isNonEmptyString(password)) {
    return res.status(400).json({ error: 'fullName, email and password are required' });
  }
  if (!EMAIL_PATTERN.test(email)) {
    return res.status(400).json({ error: 'Email is not valid' });
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return res.status(400).json({ error: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` });
  }
  if (phone !== undefined && phone !== null && typeof phone !== 'string') {
    return res.status(400).json({ error: 'Phone must be text' });
  }
  next();
}

function validateLogin(req, res, next) {
  const { email, password } = req.body || {};
  if (!isNonEmptyString(email) || !isNonEmptyString(password)) {
    return res.status(400).json({ error: 'email and password are required' });
  }
  next();
}

module.exports = { validateRegister, validateLogin, isNonEmptyString, EMAIL_PATTERN, MIN_PASSWORD_LENGTH };
