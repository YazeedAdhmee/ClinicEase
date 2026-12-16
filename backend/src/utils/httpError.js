// An error that carries an HTTP status code.
// Services throw it (e.g. new HttpError(409, 'Email is already registered'))
// and the error handler middleware turns it into a JSON response.
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

module.exports = HttpError;
