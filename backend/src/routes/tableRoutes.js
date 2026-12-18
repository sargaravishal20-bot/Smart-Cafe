const express = require("express");
const prisma = require("../config/db");
const { asyncHandler } = require("../middleware/errorHandler");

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

module.exports = router;
