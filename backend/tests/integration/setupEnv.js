// Runs before each integration test file, BEFORE the app is loaded.
// It makes the app use the test database, never the development one.
const fs = require('fs');
const path = require('path');

const envFile = path.join(__dirname, '..', '..', '.env');
if (fs.existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

if (!process.env.TEST_DATABASE_URL) {
  throw new Error('TEST_DATABASE_URL is not set (see backend/.env.example)');
}
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.JWT_SECRET = process.env.JWT_SECRET || 'integration-test-secret';
