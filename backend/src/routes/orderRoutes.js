const crypto = require("crypto");
const express = require("express");
const prisma = require("../config/db");
const { requireStaff } = require("../middleware/auth");
const { AppError, asyncHandler } = require("../middleware/errorHandler");
const {
  MAX_ACTIVE_ORDERS_PER_TABLE,
  canTransitionStatus,
  validateOrderInput,
  buildOrderItemsAndTotal,
  roundMoney,
} = require("../utils/orderLogic");
const {
  sendEvent,
  addStaffClient,
  addOrderClient,
  notifyStaff,
  notifyCustomerOrder,
} = require("../utils/sseManager");

const router = express.Router();

const ORDER_INCLUDE = {
  items: {
    include: {
      addons: true,
    },
  },
};

function generateOrderNumber() {
  const randomPart = crypto.randomInt(1000, 9999);
  const timePart = Date.now().toString().slice(-4);
  return `ORD-${timePart}${randomPart}`;
}

// POST /api/orders - Place a customer order
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const check = validateOrderInput(req.body);
    if (!check.valid) {
      throw new AppError(check.message, 400);
    }

    const tableNumber = String(req.body.tableNumber).trim();
    const tableCode = String(req.body.tableCode || "").trim();
    const customerName = String(req.body.customerName).trim();
    const customerPhone = String(req.body.customerPhone).trim();
    const idempotencyKey = req.body.idempotencyKey
      ? String(req.body.idempotencyKey).trim()
      : null;
    const expectedTotal =
      req.body.expectedTotal !== undefined ? Number(req.body.expectedTotal) : null;
    const confirmPriceChange = Boolean(req.body.confirmPriceChange);

    // 1. Prevent duplicate orders if user clicked "Place Order" multiple times
    if (idempotencyKey) {
      const existingOrder = await prisma.order.findUnique({
        where: { idempotencyKey },
        include: ORDER_INCLUDE,
      });
      if (existingOrder) {
        return res.status(200).json({
          success: true,
          duplicate: true,
          message: "Order already received.",
          data: existingOrder,
        });
      }
    }

    // 1a. Verify the 4-digit Table Code so remote users cannot spam fake orders
    const cafeTable = await prisma.cafeTable.findUnique({
      where: { tableNumber },
    });

    if (cafeTable && cafeTable.tableCode !== tableCode) {
      throw new AppError(
        `Invalid 4-digit Table Code for Table ${tableNumber}. Please check the code printed on your table QR card.`,
        403,
        { code: "INVALID_TABLE_CODE" }
      );
    }

    // 1b. Prevent prank/spam flooding from a single table
    const activeTableOrders = await prisma.order.count({
      where: {
        tableNumber,
        status: { in: ["PENDING", "PREPARING"] },
      },
    });

    if (activeTableOrders >= MAX_ACTIVE_ORDERS_PER_TABLE) {
      throw new AppError(
        `Table ${tableNumber} already has ${MAX_ACTIVE_ORDERS_PER_TABLE} active orders in queue. Please wait for current orders to complete.`,
        429,
        { code: "TABLE_ORDER_LIMIT" }
      );
    }

    // 2. Fetch live menu items & add-ons from DB (never trust frontend prices)
    const menuIds = [...new Set(req.body.items.map((i) => Number(i.menuItemId)))];
    const dbMenuItems = await prisma.menuItem.findMany({
      where: { id: { in: menuIds } },
      include: { addons: true },
    });

    const { unavailableItems, preparedItems, subtotal, totalAmount } =
      buildOrderItemsAndTotal(req.body.items, dbMenuItems);

    // 3. Reject if any item or add-on became unavailable while checking out
    if (unavailableItems.length > 0) {
      throw new AppError(
        `Some items are no longer available: ${unavailableItems.join(", ")}`,
        400,
        { code: "ITEM_UNAVAILABLE", unavailableItems }
      );
    }

    // 4. Inform customer if menu prices changed after adding to cart
    if (
      expectedTotal !== null &&
      !Number.isNaN(expectedTotal) &&
      roundMoney(expectedTotal) !== totalAmount &&
      !confirmPriceChange
    ) {
      return res.status(409).json({
        success: false,
        code: "PRICE_CHANGED",
        message: "Menu prices changed since you added items to your cart. Please review the updated total.",
        serverTotal: totalAmount,
        preparedItems,
      });
    }

    const accessToken = crypto.randomBytes(16).toString("hex");
    const orderNumber = generateOrderNumber();

    try {
      const createdOrder = await prisma.$transaction(async (tx) => {
        return tx.order.create({
          data: {
            orderNumber,
            accessToken,
            idempotencyKey,
            tableNumber,
            tableId: cafeTable ? cafeTable.id : null,
            customerName,
            customerPhone,
            status: "PENDING",
            subtotal,
            totalAmount,
            items: {
              create: preparedItems.map((item) => ({
                menuItemId: item.menuItemId,
                itemName: item.itemName,
                unitPrice: item.unitPrice,
                quantity: item.quantity,
                specialNote: item.specialNote,
                lineTotal: item.lineTotal,
                addons: {
                  create: item.addons,
                },
              })),
            },
          },
          include: ORDER_INCLUDE,
        });
      });

      // Push new order in real time to all connected staff dashboards
      notifyStaff("new_order", createdOrder);

      return res.status(201).json({
        success: true,
        data: createdOrder,
      });
    } catch (err) {
      // If two simultaneous requests raced with the same idempotencyKey, return the winner
      if (err.code === "P2002" && idempotencyKey) {
        const existingOrder = await prisma.order.findUnique({
          where: { idempotencyKey },
          include: ORDER_INCLUDE,
        });
        if (existingOrder) {
          return res.status(200).json({
            success: true,
            duplicate: true,
            data: existingOrder,
          });
        }
      }
      throw err;
    }
  })
);

// GET /api/orders/stream - SSE stream for Staff Dashboard
router.get("/stream", requireStaff, (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  sendEvent(res, "connected", { message: "Staff live stream connected" });
  addStaffClient(res);
});

// GET /api/orders - List all orders (Staff Dashboard)
router.get(
  "/",
  requireStaff,
  asyncHandler(async (req, res) => {
    const where = {};
    if (req.query.status && req.query.status !== "ALL") {
      where.status = String(req.query.status).toUpperCase();
    }

    const orders = await prisma.order.findMany({
      where,
      include: ORDER_INCLUDE,
      orderBy: { createdAt: "desc" },
    });

    res.json({ success: true, data: orders });
  })
);

// GET /api/orders/:orderNumber/stream - SSE stream for Customer order tracking
router.get(
  "/:orderNumber/stream",
  asyncHandler(async (req, res) => {
    const { orderNumber } = req.params;
    const token = req.query.token;
    const staffKey = req.headers["x-staff-key"] || req.query.staffKey;
    const expectedStaffKey = process.env.STAFF_API_KEY || "cafe-staff-123";

    const order = await prisma.order.findUnique({
      where: { orderNumber },
    });

    if (!order) {
      throw new AppError("Order not found.", 404);
    }

    const isStaff = staffKey === expectedStaffKey;
    if (!isStaff && (!token || token !== order.accessToken)) {
      throw new AppError("Valid order token is required to view this order.", 403);
    }

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders();

    sendEvent(res, "connected", { orderNumber, status: order.status });
    addOrderClient(orderNumber, res);
  })
);

// GET /api/orders/:orderNumber - Get single order (requires customer accessToken or staff key)
router.get(
  "/:orderNumber",
  asyncHandler(async (req, res) => {
    const { orderNumber } = req.params;
    const token = req.query.token || req.headers["x-order-token"];
    const staffKey = req.headers["x-staff-key"];
    const expectedStaffKey = process.env.STAFF_API_KEY || "cafe-staff-123";

    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: ORDER_INCLUDE,
    });

    if (!order) {
      throw new AppError("Order not found.", 404);
    }

    const isStaff = staffKey === expectedStaffKey;
    if (!isStaff && (!token || token !== order.accessToken)) {
      throw new AppError("Access denied. Invalid or missing order token.", 403);
    }

    res.json({ success: true, data: order });
  })
);

// PATCH /api/orders/:id/status - Update order status (Staff Dashboard)
router.patch(
  "/:id/status",
  requireStaff,
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const nextStatus = String(req.body.status || "").toUpperCase();
    const expectedVersion =
      req.body.version !== undefined ? Number(req.body.version) : null;

    const validStatuses = ["PENDING", "PREPARING", "READY", "COMPLETED", "CANCELLED"];
    if (!validStatuses.includes(nextStatus)) {
      throw new AppError(`Invalid status. Must be one of: ${validStatuses.join(", ")}`, 400);
    }

    const existing = await prisma.order.findUnique({ where: { id } });
    if (!existing) {
      throw new AppError("Order not found.", 404);
    }

    if (!canTransitionStatus(existing.status, nextStatus)) {
      throw new AppError(
        `Invalid status transition: cannot move order from ${existing.status} to ${nextStatus}.`,
        400
      );
    }

    // Prevent two staff members from overwriting each other's simultaneous update
    const whereClause =
      expectedVersion !== null ? { id, version: expectedVersion } : { id, status: existing.status };

    const updateResult = await prisma.order.updateMany({
      where: whereClause,
      data: {
        status: nextStatus,
        version: { increment: 1 },
      },
    });

    if (updateResult.count === 0) {
      throw new AppError(
        "Order was already updated by another staff member. Please refresh.",
        409,
        { code: "VERSION_CONFLICT" }
      );
    }

    const updatedOrder = await prisma.order.findUnique({
      where: { id },
      include: ORDER_INCLUDE,
    });

    // Notify both staff dashboards and the customer watching this order
    notifyStaff("order_updated", updatedOrder);
    notifyCustomerOrder(updatedOrder.orderNumber, updatedOrder);

    res.json({ success: true, data: updatedOrder });
  })
);

module.exports = router;
