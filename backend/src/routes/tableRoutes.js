const crypto = require("crypto");
const express = require("express");
const prisma = require("../config/db");
const { requireStaff } = require("../middleware/auth");
const { AppError, asyncHandler } = require("../middleware/errorHandler");

const router = express.Router();

// List all cafe tables for QR code generation and table selection
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const tables = await prisma.cafeTable.findMany({
      orderBy: { tableNumber: "asc" },
    });
    res.json({ success: true, data: tables });
  })
);

// POST /api/tables/:tableNumber/rotate-code - Staff generates a new 4-digit PIN for a table
router.post(
  "/:tableNumber/rotate-code",
  requireStaff,
  asyncHandler(async (req, res) => {
    const tableNumber = String(req.params.tableNumber || "").trim();
    const existing = await prisma.cafeTable.findUnique({
      where: { tableNumber },
    });

    if (!existing) {
      throw new AppError("Table not found.", 404);
    }

    const newCode = String(crypto.randomInt(1000, 9999));
    const updated = await prisma.cafeTable.update({
      where: { tableNumber },
      data: { tableCode: newCode },
    });

    res.json({ success: true, data: updated });
  })
);

module.exports = router;
