// Entry point: starts the HTTP server on the configured port.
const env = require('./config/env');
const app = require('./app');

// Without a secret, tokens could not be signed safely: stop immediately.
if (!env.jwtSecret) {
  console.error('JWT_SECRET is not set. Add it to backend/.env or the environment.');
  process.exit(1);
}

app.listen(env.port, () => {
  console.log(`ClinicEase API running on http://localhost:${env.port}`);
});
