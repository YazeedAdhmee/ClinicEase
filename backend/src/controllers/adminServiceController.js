// Controllers for /api/admin/services
const adminServiceService = require('../services/adminServiceService');

async function list(req, res) {
  const services = await adminServiceService.listServices();
  res.json({ services });
}

async function create(req, res) {
  const service = await adminServiceService.createService(req.body);
  res.status(201).json({ service });
}

async function update(req, res) {
  const service = await adminServiceService.updateService(Number(req.params.id), req.body);
  res.json({ service });
}

async function remove(req, res) {
  await adminServiceService.deleteService(Number(req.params.id));
  res.status(204).end();
}

module.exports = { list, create, update, remove };
