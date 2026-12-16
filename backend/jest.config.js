// Jest settings for UNIT tests: fast tests with mocked repositories, no database.
module.exports = {
  testEnvironment: 'node',
  testMatch: ['<rootDir>/tests/unit/**/*.test.js'],
  setupFiles: ['<rootDir>/tests/unit/setupEnv.js'],
};
