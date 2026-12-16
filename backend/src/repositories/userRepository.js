// REPOSITORY PATTERN
// Repositories are the ONLY files that talk to the database. Services call
// these functions instead of using Prisma directly, so:
//  - all queries for users are in one place, and
//  - unit tests can replace this file with a fake (mock) and test the
//    business rules without a real database.
const prisma = require('../config/db');

const userRepository = {
  findByEmail(email) {
    return prisma.user.findUnique({ where: { email } });
  },

  findById(id) {
    return prisma.user.findUnique({ where: { id } });
  },

  create(data) {
    return prisma.user.create({ data });
  },
};

module.exports = userRepository;
