// Custom error class so route handlers can pass clean HTTP status codes
class AppError extends Error {
  constructor(message, statusCode = 500, extra = {}) {
    super(message);
    this.statusCode = statusCode;
    this.extra = extra;
  }
}

// Wraps async routes so any thrown error goes straight to errorHandler
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

// Centralized Express error handler
function errorHandler(err, req, res, next) {
  // Handle known Prisma errors cleanly
  if (err.code === "P2002") {
    return res.status(409).json({
      success: false,
      message: "A record with this unique value already exists.",
    });
  }

  if (err.code === "P2025") {
    return res.status(404).json({
      success: false,
      message: "Requested record was not found.",
    });
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal server error";

  if (statusCode >= 500) {
    console.error("Server Error:", err);
  }

  return res.status(statusCode).json({
    success: false,
    message,
    ...err.extra,
  });
}

module.exports = { AppError, asyncHandler, errorHandler };
