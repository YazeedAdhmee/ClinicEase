// Controllers read the HTTP request, call a service, and send the response.
const authService = require('../services/authService');

async function register(req, res) {
  const user = await authService.register(req.body);
  res.status(201).json({ user });
}

module.exports = { register };
