// Controllers for the public catalogue (services and doctors).
const catalogService = require('../services/catalogService');

async function listServices(req, res) {
  const services = await catalogService.listServices();
  res.json({ services });
}

async function listDoctors(req, res) {
  const doctors = await catalogService.listDoctors({
    serviceId: req.query.serviceId ? Number(req.query.serviceId) : undefined,
    specialty: req.query.specialty ? req.query.specialty.trim() : undefined,
  });
  res.json({ doctors });
}

module.exports = { listServices, listDoctors };
