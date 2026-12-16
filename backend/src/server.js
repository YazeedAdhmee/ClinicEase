// Entry point: starts the HTTP server on the chosen port.
const app = require('./app');

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`ClinicEase API running on http://localhost:${PORT}`);
});
