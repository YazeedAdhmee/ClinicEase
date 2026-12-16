// REPOSITORY PATTERN: the only place that queries the "services" table.
// (See userRepository.js for why we use repositories.)
const prisma = require('../config/db');

const serviceRepository = {
  findAllActive() {
    return prisma.service.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } });
  },

  findByIds(ids) {
    return prisma.service.findMany({ where: { id: { in: ids } } });
  },

  findById(id) {
    return prisma.service.findUnique({ where: { id } });
  },
};

module.exports = serviceRepository;
