// Admin management of clinic services (BR-08: admins only).
const serviceRepository = require('../repositories/serviceRepository');
const appointmentRepository = require('../repositories/appointmentRepository');
const HttpError = require('../utils/httpError');

async function findServiceOr404(id) {
  const service = await serviceRepository.findById(id);
  if (!service) {
    throw new HttpError(404, 'Service not found');
  }
  return service;
}

// Service names are unique: another service may not use the same name.
async function checkNameIsFree(name, ownId) {
  const existing = await serviceRepository.findByName(name);
  if (existing && existing.id !== ownId) {
    throw new HttpError(409, 'A service with this name already exists');
  }
}

function listServices() {
  return serviceRepository.findAll();
}

async function createService({ name, description }) {
  const cleanName = name.trim();
  await checkNameIsFree(cleanName, null);
  return serviceRepository.create({ name: cleanName, description: description || null });
}

async function updateService(id, { name, description, isActive }) {
  await findServiceOr404(id);
  const cleanName = name.trim();
  await checkNameIsFree(cleanName, id);
  return serviceRepository.update(id, {
    name: cleanName,
    description: description || null,
    isActive, // undefined = keep the current value
  });
}

// BR-10: a service with upcoming BOOKED appointments cannot be deleted,
// only deactivated (PUT with isActive: false).
async function deleteService(id, now = new Date()) {
  await findServiceOr404(id);

  if (await appointmentRepository.countUpcomingBookedForService(id, now) > 0) {
    throw new HttpError(409, 'This service has upcoming booked appointments. Deactivate it instead.');
  }
  if (await appointmentRepository.countForService(id) > 0) {
    throw new HttpError(409, 'This service has appointment history. Deactivate it instead.');
  }

  await serviceRepository.delete(id);
}

module.exports = { listServices, createService, updateService, deleteService };
