const AppError = require("../utils/AppError");

// Consistent error shape: { success:false, message, errors? }. Internals are never leaked.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, _req, res, _next) => {
  let status = err.status || 500;
  let message = err.message;

  if (err.type === "entity.parse.failed") { status = 400; message = "Malformed JSON body"; }
  else if (err.type === "entity.too.large") { status = 413; message = "Request body too large"; }
  else if (err.name === "ValidationError") { status = 400; message = "Validation failed"; }
  else if (err.name === "CastError") { status = 400; message = "Invalid identifier"; }
  else if (err.code === 11000) { status = 409; message = "Duplicate value"; }

  if (status >= 500) {
    console.error(err);
    // Our own AppErrors (e.g. 502 AI unavailable, 503 not configured) carry a safe, user-facing message.
    // Anything unexpected stays generic so internals are never leaked.
    if (!(err instanceof AppError)) message = "Internal server error";
  }
  res.status(status).json({ success: false, message, ...(err.details && { errors: err.details }) });
};

module.exports = { errorHandler };

