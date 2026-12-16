// Jest settings for INTEGRATION tests: real HTTP requests (Supertest)
// against the real app and a SEPARATE test database (TEST_DATABASE_URL).
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/integration/**/*.test.js'],
  // Runs once before all tests: applies the migrations to the test database.
  globalSetup: '<rootDir>/tests/integration/globalSetup.js',
  // Runs before each test file: points Prisma to the test database.
  setupFiles: ['<rootDir>/tests/integration/setupEnv.js'],
};
