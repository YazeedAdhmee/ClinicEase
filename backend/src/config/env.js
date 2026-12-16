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
  // Secret key used to sign and verify JWT tokens. Must stay private.
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: '24h',
  // Address of the deployed frontend, e.g. https://clinicease.onrender.com.
  // Needed only when the frontend runs on another domain (Render).
  corsOrigin: process.env.CORS_ORIGIN,
};
