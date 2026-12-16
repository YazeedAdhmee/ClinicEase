// All settings come from environment variables, read in one place.
// Locally they are loaded from backend/.env; in Docker and on Render
// they are set directly, so the file is optional.
const fs = require('fs');
const path = require('path');

const envFile = path.join(__dirname, '..', '..', '.env');
if (fs.existsSync(envFile)) {
  process.loadEnvFile(envFile);
}

module.exports = {
  port: process.env.PORT || 5000,
};
