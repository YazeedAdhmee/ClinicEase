// SINGLETON PATTERN
// The whole app shares ONE PrismaClient object. Node.js caches a module
// after the first require(), so every file that requires this one gets the
// same instance. One client = one connection pool to PostgreSQL, instead of
// opening new database connections for every request.
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

module.exports = prisma;
