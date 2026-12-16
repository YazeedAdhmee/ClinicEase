// Public catalogue: the services and doctors a visitor can browse.
const serviceRepository = require('../repositories/serviceRepository');
const doctorRepository = require('../repositories/doctorRepository');

// Shape of a doctor in public API responses.
function toPublicDoctor(doctor) {
  return {
    id: doctor.id,
    fullName: doctor.user.fullName,
    specialty: doctor.specialty,
    bio: doctor.bio,
    // Only services that are still offered.
    services: doctor.services
      .filter((link) => link.service.isActive)
      .map((link) => ({ id: link.service.id, name: link.service.name })),
  };
}

function listServices() {
  return serviceRepository.findAllActive();
}

async function listDoctors({ serviceId, specialty }) {
  const doctors = await doctorRepository.findActive({ serviceId, specialty });
  return doctors.map(toPublicDoctor);
}

module.exports = { listServices, listDoctors, toPublicDoctor };
