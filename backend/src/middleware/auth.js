// Authentication and authorization middleware.
const jwt = require('jsonwebtoken');
const env = require('../config/env');

// authenticate: the request must carry a valid token in the header
//   Authorization: Bearer <token>
// On success, req.user = { id, role } for the next middleware/controller.
function authenticate(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Missing or invalid token' });
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret);
    req.user = { id: payload.id, role: payload.role };
    return next();
  } catch {
    // Wrong signature or expired token.
    return res.status(401).json({ error: 'Missing or invalid token' });
  }
}

// authorize('ADMIN'): only the listed roles may continue (role-based access).
// Always used after authenticate, so req.user exists.
function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have permission for this action' });
    }
    return next();
  };
}

module.exports = { authenticate, authorize };
