// Controllers read the HTTP request, call a service, and send the response.
const authService = require('../services/authService');

async function register(req, res) {
  const user = await authService.register(req.body);
  res.status(201).json({ user });
}

async function login(req, res) {
  const result = await authService.login(req.body);
  res.json(result); // { token, user }
}

async function me(req, res) {
  const user = await authService.getCurrentUser(req.user.id);
  res.json({ user });
}

module.exports = { register, login, me };
