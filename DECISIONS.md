# Architecture & Product Decisions

This document explains the key technical and business-logic decisions made in the **Smart Cafe Ordering & Kitchen Management System**.

## 1. Server-Side Price & Total Calculation
- **Rule**: The backend **never trusts prices sent by the frontend**.
- **How it works**: When `POST /api/orders` is called, the frontend sends only `menuItemId`, `addonIds`, and `quantity`. The backend fetches the current `MenuItem` and `Addon` rows directly from PostgreSQL and computes `lineTotal`, `subtotal`, and `totalAmount` in `backend/src/utils/orderLogic.js`.

## 2. Handling Price Changes While Items Are in Cart
- **Scenario**: A staff member updates the price of Cold Coffee from Rs. 120 to Rs. 140 while a customer still has Rs. 120 in their browser cart.
- **How it works**:
  1. The frontend sends `expectedTotal` (the total shown in the cart) alongside the order items.
  2. The backend calculates the live `totalAmount` from the database.
  3. If `expectedTotal !== totalAmount` (and `confirmPriceChange` is `false`), the backend returns HTTP `409 Conflict` (`code: "PRICE_CHANGED"`) with the updated item prices and `serverTotal`.
  4. The customer cart updates immediately and shows a clear warning banner asking the customer to confirm the new total before placing the order.

## 3. Handling Unavailable Items During Checkout
- **Scenario**: An item or add-on is disabled (`isAvailable = false`) or deleted after a customer adds it to their cart.
- **How it works**: `buildOrderItemsAndTotal()` checks `isAvailable` for every requested item and add-on. If any are missing or disabled, the backend rejects the entire order with `400 Bad Request` (`code: "ITEM_UNAVAILABLE"`) and lists the unavailable item names. No partial order is created, and the UI offers a one-click button to remove those items from the cart.

## 4. Preventing Duplicate Orders (Idempotency)
- **Scenario**: A customer taps "Place Order" multiple times on a slow network connection.
- **How it works**:
  1. The frontend disables the submit button while waiting and attaches a unique `idempotencyKey` (UUID) for the checkout attempt.
  2. `Order.idempotencyKey` is a `@unique` column in PostgreSQL.
  3. If the same `idempotencyKey` arrives again (or two requests race simultaneously), the backend returns the already-created order (`200 OK`) instead of creating a duplicate.

## 5. Preserving Historical Orders & Prices
- **Scenario**: A menu item's name or price changes later, or an item is deleted from the menu.
- **How it works**: `OrderItem` stores snapshot fields (`itemName`, `unitPrice`, `lineTotal`) and `OrderItemAddon` stores (`addonName`, `addonPrice`). Foreign keys (`menuItemId`, `addonId`) use `onDelete: SetNull`, so past receipts and kitchen history never change when the menu is edited or items are deleted.

## 6. Preventing Invalid Status Transitions & Conflicting Updates
- **Valid Flow**: `PENDING -> PREPARING -> READY -> COMPLETED` (and `PENDING` or `PREPARING -> CANCELLED`).
- **Invalid Transitions**: Enforced via `ALLOWED_TRANSITIONS` in `orderLogic.js`. For example, a `COMPLETED` or `CANCELLED` order cannot move back to `PREPARING`.
- **Conflicting Staff Updates**: Each order has a `version` integer. When a staff dashboard updates an order, it sends the `version` it currently sees. The backend performs an atomic `updateMany` matching `{ id, version }`. If another staff member already updated the order first, `count` is `0` and the backend returns `409 Conflict`, prompting the second dashboard to refresh the latest status.

## 7. Protecting Customer Order Privacy Without Login
- **Scenario**: Customers order without creating an account, so anyone guessing `ORD-1001` or `ORD-1002` should not be able to read someone else's name, phone number, or order details.
- **How it works**: When an order is created, the backend generates a random `accessToken`. Customer order lookup (`GET /api/orders/:orderNumber`) and SSE stream (`GET /api/orders/:orderNumber/stream`) require the matching `?token=` query parameter (or a valid `x-staff-key` header for staff).

## 8. Real-Time Choice: Server-Sent Events (SSE)
- **Why SSE over WebSockets or Polling**:
  - Real-time notifications in this app are one-way (server pushes new orders to `/staff` and status updates to `/order/:orderNumber`; actions are already sent via REST `POST`/`PATCH`).
  - SSE works natively over standard HTTP using Express `res.write()` and browser `EventSource`, requiring zero extra libraries (no Socket.IO) and auto-reconnecting on network drops.

## 9. Fake Order, Spam & Walkout Prevention
- **Dynamic 4-Digit Table Code**: Each `CafeTable` has a 4-digit `tableCode` shown on its physical QR card (and auto-filled when scanned via QR `?table=T1&code=4109`). `POST /api/orders` verifies this code so remote users cannot spam fake orders without physically being at the table. Staff can rotate any table's code with 1 click in `/staff`.
- **Fake Name & Phone Rejection**: Both frontend and backend reject dummy names (`test`, `asdf`, `fake`) and obvious dummy numbers (`0000000000`, `9999999999`, `1234567890`, or 10-digit numbers not starting with `6-9`).
- **Per-Table Active Order Cap**: A single table can have at most `3` active (`PENDING` or `PREPARING`) orders at once (`429 Too Many Requests`), stopping automated or prank order flooding.
- **Pre-Cook Verification (`PENDING` + Walkout Alert)**: New orders always enter `PENDING` rather than immediately cooking; high-value or large orders (`>= ₹500` or `4+ items`) display a **`Verify at Table`** warning banner on the Staff Kitchen Board so staff confirm with the table before preparing.
