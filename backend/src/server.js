require("dotenv").config();
const express = require("express");
const cors = require("cors");
const swaggerUi = require("swagger-ui-express");

const swaggerSpec = require("./config/swagger");
const { requireStaff } = require("./middleware/auth");
const { errorHandler } = require("./middleware/errorHandler");
const { startKeepAlive } = require("./utils/keepAlive");
const tableRoutes = require("./routes/tableRoutes");
const menuRoutes = require("./routes/menuRoutes");
const orderRoutes = require("./routes/orderRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_URL || "*",
  })
);
app.use(express.json());

// Health check
app.get("/api/health", (req, res) => {
  res.json({ success: true, message: "Smart Cafe API is running" });
});

// Verify staff passcode against STAFF_API_KEY
app.get("/api/staff/verify", requireStaff, (req, res) => {
  res.json({ success: true, message: "Staff passcode verified" });
});

// Swagger OpenAPI docs
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// API routes
app.use("/api/tables", tableRoutes);
app.use("/api", menuRoutes);
app.use("/api/orders", orderRoutes);

// 404 handler for unknown API routes
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

// Centralized error handler
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`Swagger docs available at http://localhost:${PORT}/api/docs`);
  startKeepAlive();
});
