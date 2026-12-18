const { AppError } = require("../middleware/errorHandler");

// Simple staff protection using an API key header (x-staff-key)
function requireStaff(req, res, next) {
  const expectedKey = process.env.STAFF_API_KEY || "cafe-staff-123";
  const providedKey = req.headers["x-staff-key"] || req.query.staffKey;

  if (!providedKey || providedKey !== expectedKey) {
    return next(
      new AppError("Staff authorization required. Provide valid x-staff-key header.", 401)
    );
  }

  next();
}

module.exports = { requireStaff };
