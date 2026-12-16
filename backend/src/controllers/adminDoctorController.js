// Controllers for /api/admin/doctors
const adminDoctorService = require('../services/adminDoctorService');

// serviceIds may arrive as strings ("1") from a form: convert to numbers.
function readServiceIds(body) {
  return body.serviceIds ? body.serviceIds.map(Number) : undefined;
}

async function list(req, res) {
  const doctors = await adminDoctorService.listDoctors();
  res.json({ doctors });
}

async function create(req, res) {
  const doctor = await adminDoctorService.createDoctor({ ...req.body, serviceIds: readServiceIds(req.body) });
  res.status(201).json({ doctor });
}

async function update(req, res) {
  const doctor = await adminDoctorService.updateDoctor(Number(req.params.id), {
    ...req.body,
    serviceIds: readServiceIds(req.body),
  });
  res.json({ doctor });
}

async function remove(req, res) {
  await adminDoctorService.deleteDoctor(Number(req.params.id));
  res.status(204).end();
}

module.exports = { list, create, update, remove };
