// Last middleware: turns any error into the API error format { "error": "..." }.
// Express 5 sends errors thrown in async handlers here automatically.
const HttpError = require('../utils/httpError');

function errorHandler(err, req, res, _next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }
  // The request body was not valid JSON.
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must be valid JSON' });
  }
  // Prisma: a unique column (e.g. email) already has this value.
  if (err.code === 'P2002') {
    return res.status(409).json({ error: 'A record with this value already exists' });
  }
  // Prisma: two transactions clashed (e.g. two bookings of the same slot
  // at the same moment). The transaction was rolled back.
  if (err.code === 'P2034') {
    return res.status(409).json({ error: 'This time was just taken, please choose another slot' });
  }
  console.error(err);
  return res.status(500).json({ error: 'Internal server error' });
}

module.exports = errorHandler;
