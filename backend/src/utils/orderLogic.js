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

const MAX_ACTIVE_ORDERS_PER_TABLE = 3;

const BLOCKED_FAKE_NAMES = new Set([
  "test",
  "testing",
  "fake",
  "asdf",
  "qwerty",
  "demo",
  "admin",
  "null",
  "none",
  "abc",
]);

function isLikelyFakeName(name) {
  const clean = name.trim().toLowerCase();
  if (clean.length < 2) return true;
  if (BLOCKED_FAKE_NAMES.has(clean)) return true;
  // Must contain at least 2 letters and not be a single repeated character (e.g. "aaaa")
  const lettersOnly = clean.replace(/[^a-z]/g, "");
  if (lettersOnly.length < 2) return true;
  if (/^(.)\1+$/.test(lettersOnly)) return true;
  return false;
}

function isLikelyFakePhone(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length < 10 || digits.length > 15) return true;

  // Reject all identical digits (e.g. 0000000000, 9999999999)
  if (/^(\d)\1+$/.test(digits)) return true;

  // Reject obvious dummy sequences
  if (digits === "1234567890" || digits === "0123456789") return true;

  // Standard 10-digit mobile numbers start with 6-9
  if (digits.length === 10 && !/^[6-9]\d{9}$/.test(digits)) return true;

  return false;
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

  if (isLikelyFakeName(customerName)) {
    return { valid: false, message: "Please enter a valid real name (at least 2 letters)." };
  }

  if (isLikelyFakePhone(customerPhone)) {
    return {
      valid: false,
      message: "Please enter a valid 10-digit mobile number (dummy numbers like 9999999999 are not allowed).",
    };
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
  MAX_ACTIVE_ORDERS_PER_TABLE,
  roundMoney,
  canTransitionStatus,
  isLikelyFakeName,
  isLikelyFakePhone,
  validateOrderInput,
  buildOrderItemsAndTotal,
};
