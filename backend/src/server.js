// Entry point: starts the HTTP server on the configured port.
const env = require('./config/env');
const app = require('./app');

app.listen(env.port, () => {
  console.log(`ClinicEase API running on http://localhost:${env.port}`);
});
