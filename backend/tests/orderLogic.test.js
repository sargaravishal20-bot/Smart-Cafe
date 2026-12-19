const test = require("node:test");
const assert = require("node:assert/strict");

const {
  canTransitionStatus,
  validateOrderInput,
  buildOrderItemsAndTotal,
} = require("../src/utils/orderLogic");

const sampleMenu = [
  {
    id: 1,
    name: "Cold Coffee",
    price: 120,
    isAvailable: true,
    addons: [
      { id: 10, name: "Extra Chocolate", price: 30, isAvailable: true },
      { id: 11, name: "Ice Cream", price: 40, isAvailable: true },
      { id: 12, name: "Disabled Addon", price: 20, isAvailable: false },
    ],
  },
  {
    id: 2,
    name: "Sold Out Cake",
    price: 150,
    isAvailable: false,
    addons: [],
  },
];

test("calculates order subtotal and total strictly from DB prices", () => {
  const requested = [
    {
      menuItemId: 1,
      quantity: 2,
      addonIds: [10, 11],
      specialNote: "less sugar",
      // Even if a client sends a fake price, it must be ignored
      price: 1,
    },
  ];

  const result = buildOrderItemsAndTotal(requested, sampleMenu);

  assert.equal(result.unavailableItems.length, 0);
  // (120 + 30 + 40) * 2 = 380
  assert.equal(result.subtotal, 380);
  assert.equal(result.totalAmount, 380);
  assert.equal(result.preparedItems[0].itemName, "Cold Coffee");
  assert.equal(result.preparedItems[0].addons.length, 2);
});

test("catches unavailable menu items during checkout", () => {
  const requested = [{ menuItemId: 2, quantity: 1, addonIds: [] }];
  const result = buildOrderItemsAndTotal(requested, sampleMenu);

  assert.deepEqual(result.unavailableItems, ["Sold Out Cake"]);
});

test("catches unavailable add-ons during checkout", () => {
  const requested = [{ menuItemId: 1, quantity: 1, addonIds: [12] }];
  const result = buildOrderItemsAndTotal(requested, sampleMenu);

  assert.deepEqual(result.unavailableItems, ["Cold Coffee (Disabled Addon)"]);
});

test("validates customer details and cart items", () => {
  assert.equal(
    validateOrderInput({
      tableNumber: "T1",
      customerName: "Aarav",
      customerPhone: "9876543210",
      items: [{ menuItemId: 1, quantity: 1 }],
    }).valid,
    true
  );

  assert.equal(
    validateOrderInput({
      tableNumber: "",
      customerName: "Aarav",
      customerPhone: "9876543210",
      items: [{ menuItemId: 1, quantity: 1 }],
    }).valid,
    false
  );

  assert.equal(
    validateOrderInput({
      tableNumber: "T1",
      customerName: "Aarav",
      customerPhone: "123",
      items: [{ menuItemId: 1, quantity: 1 }],
    }).valid,
    false
  );

  assert.equal(
    validateOrderInput({
      tableNumber: "T1",
      customerName: "Aarav",
      customerPhone: "9876543210",
      items: [],
    }).valid,
    false
  );
});

test("rejects obvious fake names and dummy phone numbers", () => {
  assert.equal(
    validateOrderInput({
      tableNumber: "T1",
      customerName: "test",
      customerPhone: "9876543210",
      items: [{ menuItemId: 1, quantity: 1 }],
    }).valid,
    false
  );

  assert.equal(
    validateOrderInput({
      tableNumber: "T1",
      customerName: "asdf",
      customerPhone: "9876543210",
      items: [{ menuItemId: 1, quantity: 1 }],
    }).valid,
    false
  );

  for (const badPhone of ["0000000000", "9999999999", "1234567890", "5555555555"]) {
    assert.equal(
      validateOrderInput({
        tableNumber: "T1",
        customerName: "Aarav",
        customerPhone: badPhone,
        items: [{ menuItemId: 1, quantity: 1 }],
      }).valid,
      false
    );
  }
});

test("enforces allowed order status transitions", () => {
  assert.equal(canTransitionStatus("PENDING", "PREPARING"), true);
  assert.equal(canTransitionStatus("PENDING", "CANCELLED"), true);
  assert.equal(canTransitionStatus("PREPARING", "READY"), true);
  assert.equal(canTransitionStatus("READY", "COMPLETED"), true);

  // Invalid transitions
  assert.equal(canTransitionStatus("PENDING", "COMPLETED"), false);
  assert.equal(canTransitionStatus("COMPLETED", "PREPARING"), false);
  assert.equal(canTransitionStatus("CANCELLED", "PREPARING"), false);
  assert.equal(canTransitionStatus("READY", "CANCELLED"), false);
});
