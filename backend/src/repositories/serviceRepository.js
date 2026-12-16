// REPOSITORY PATTERN: the only place that queries the "services" table.
// (See userRepository.js for why we use repositories.)
const prisma = require('../config/db');

const serviceRepository = {
  findAllActive() {
    return prisma.service.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } });
  },

  // Active and inactive services (admin view).
  findAll() {
    return prisma.service.findMany({ orderBy: { name: 'asc' } });
  },

  findByIds(ids) {
    return prisma.service.findMany({ where: { id: { in: ids } } });
  },

  findById(id) {
    return prisma.service.findUnique({ where: { id } });
  },

  findByName(name) {
    return prisma.service.findUnique({ where: { name } });
  },

  create(data) {
    return prisma.service.create({ data });
  },

  update(id, data) {
    return prisma.service.update({ where: { id }, data });
  },

  // Links to doctors (doctor_services) are deleted automatically (Cascade).
  delete(id) {
    return prisma.service.delete({ where: { id } });
  },
};

module.exports = serviceRepository;
