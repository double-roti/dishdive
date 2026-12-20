// Small error type so controllers/middleware can raise HTTP errors consistently.
class AppError extends Error {
  constructor(message, status = 400, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
module.exports = AppError;
