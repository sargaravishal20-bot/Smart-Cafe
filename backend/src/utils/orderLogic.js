// Valid order status flow enforced by the backend
const ALLOWED_TRANSITIONS = {
  PENDING: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY", "CANCELLED"],
  READY: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

function roundMoney(value) {
  return Math.round(Number(value) * 100) / 100;
}

function canTransitionStatus(currentStatus, nextStatus) {
  const allowedNext = ALLOWED_TRANSITIONS[currentStatus];
  if (!allowedNext) return false;
  return allowedNext.includes(nextStatus);
}

function validateOrderInput(body) {
  if (!body || typeof body !== "object") {
    return { valid: false, message: "Request body is required." };
  }

  const tableNumber = String(body.tableNumber || "").trim();
  const customerName = String(body.customerName || "").trim();
  const customerPhone = String(body.customerPhone || "").trim();

  if (!tableNumber) {
    return { valid: false, message: "Table number is required." };
  }

  if (customerName.length < 2) {
    return { valid: false, message: "Customer name must be at least 2 characters." };
  }

  // Keep only digits to check phone length (supports 10-digit local or country codes)
  const phoneDigits = customerPhone.replace(/\D/g, "");
  if (phoneDigits.length < 10 || phoneDigits.length > 15) {
    return { valid: false, message: "Please enter a valid 10-digit phone number." };
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return { valid: false, message: "Order must contain at least one item." };
  }

  for (const item of body.items) {
    const qty = Number(item.quantity);
    if (!item.menuItemId || !Number.isInteger(qty) || qty < 1 || qty > 50) {
      return {
        valid: false,
        message: "Each order item needs a valid menuItemId and quantity (1 to 50).",
      };
    }
    if (item.addonIds !== undefined && !Array.isArray(item.addonIds)) {
      return { valid: false, message: "addonIds must be an array of add-on IDs." };
    }
  }

  return { valid: true };
}

/**
 * Calculates order totals strictly from database records (never trusts client prices).
 * Also catches items or add-ons that became unavailable while the customer was checking out.
 */
function buildOrderItemsAndTotal(requestedItems, dbMenuItems) {
  const menuById = new Map(dbMenuItems.map((item) => [item.id, item]));
  const unavailableItems = [];
  const preparedItems = [];
  let subtotal = 0;

  for (const reqItem of requestedItems) {
    const menuItem = menuById.get(Number(reqItem.menuItemId));

    if (!menuItem || !menuItem.isAvailable) {
      unavailableItems.push(menuItem ? menuItem.name : `Item #${reqItem.menuItemId}`);
      continue;
    }

    const requestedAddonIds = [...new Set((reqItem.addonIds || []).map(Number))];
    const addonById = new Map(menuItem.addons.map((a) => [a.id, a]));
    const selectedAddons = [];

    for (const addonId of requestedAddonIds) {
      const addon = addonById.get(addonId);
      if (!addon || !addon.isAvailable) {
        unavailableItems.push(
          addon ? `${menuItem.name} (${addon.name})` : `Add-on #${addonId}`
        );
      } else {
        selectedAddons.push(addon);
      }
    }

    const addonsSum = selectedAddons.reduce((sum, a) => sum + a.price, 0);
    const singleItemPrice = roundMoney(menuItem.price + addonsSum);
    const quantity = Number(reqItem.quantity);
    const lineTotal = roundMoney(singleItemPrice * quantity);

    subtotal = roundMoney(subtotal + lineTotal);

    preparedItems.push({
      menuItemId: menuItem.id,
      itemName: menuItem.name,
      unitPrice: menuItem.price,
      quantity,
      specialNote: String(reqItem.specialNote || "").trim().slice(0, 200),
      lineTotal,
      addons: selectedAddons.map((a) => ({
        addonId: a.id,
        addonName: a.name,
        addonPrice: a.price,
      })),
    });
  }

  return {
    unavailableItems,
    preparedItems,
    subtotal,
    totalAmount: subtotal,
  };
}

module.exports = {
  ALLOWED_TRANSITIONS,
  roundMoney,
  canTransitionStatus,
  validateOrderInput,
  buildOrderItemsAndTotal,
};
