# Interview Explanation Guide (Simple & Clear)

Use this guide to quickly understand and explain every connection, file, and rule in your Smart Cafe project.

---

## 1. How Everything Connects (Big Picture)
1. **Frontend (`frontend/src/api/api.js`)** talks to **Backend (`backend/src/server.js`)** using `fetch()` HTTP calls to `VITE_API_URL` (default `http://localhost:5000`).
2. **Backend (`backend/src/routes/*.js`)** talks to **PostgreSQL** using **Prisma (`backend/src/config/db.js`)**, which reads `DATABASE_URL` from `.env`.
3. **Real-Time Updates (`backend/src/utils/sseManager.js`)** use **Server-Sent Events (SSE)** so the backend pushes events directly to open browser tabs without refreshing.

---

## 2. File-by-File Map (What Each File Does)

### Backend (`backend/`)
- `prisma/schema.prisma`: Defines all 7 database tables (`CafeTable`, `Category`, `MenuItem`, `Addon`, `Order`, `OrderItem`, `OrderItemAddon`).
- `prisma/seed.js`: Inserts 6 tables (`T1`–`T6`), 3 categories, and 8 café items with add-ons so the app works immediately.
- `src/server.js`: Starts Express, enables `cors()`, parses JSON, serves Swagger docs at `/api/docs`, mounts routes, and connects `errorHandler`.
- `src/config/db.js`: Creates and exports one shared `PrismaClient` instance.
- `src/config/swagger.js`: Plain JS object describing all API endpoints for `/api/docs`.
- `src/middleware/auth.js`: `requireStaff()` checks the `x-staff-key` header (or `?staffKey=` for SSE) against `process.env.STAFF_API_KEY`.
- `src/middleware/errorHandler.js`: `AppError` (custom error with HTTP status) + `asyncHandler` (catches async errors) + `errorHandler` (sends clean JSON errors).
- `src/utils/orderLogic.js`: Pure business logic functions:
  - `ALLOWED_TRANSITIONS` & `canTransitionStatus()` — stops invalid status jumps.
  - `validateOrderInput()` — checks customer name, 10-digit phone, table, and items.
  - `buildOrderItemsAndTotal()` — calculates total strictly from DB prices and catches unavailable items.
- `src/utils/sseManager.js`: Keeps active SSE response streams in memory (`staffClients` and `orderClients`) and sends `new_order` / `order_updated` events.
- `src/routes/tableRoutes.js`: `GET /api/tables`.
- `src/routes/menuRoutes.js`: Categories, Menu items, and Add-ons CRUD + search/filter/sort.
- `src/routes/orderRoutes.js`: Checkout (`POST /api/orders`), order lookup (`GET /api/orders/:orderNumber`), staff list (`GET /api/orders`), status update (`PATCH /api/orders/:id/status`), and SSE streams.

### Frontend (`frontend/src/`)
- `api/api.js`: All `fetch()` functions + `getStaffKey()` / `setStaffKey()`.
- `pages/HomePage.jsx`: Shows all café tables with real QR codes (`QRCodeSVG`) linking to `/menu?table=T1`, etc.
- `pages/MenuPage.jsx`: Customer menu with search, category, veg/non-veg, price sort, `ItemModal`, and `CartDrawer`.
- `components/ItemModal.jsx`: Lets customer pick add-ons, quantity, and special instructions (`"less sugar"`).
- `components/CartDrawer.jsx`: Shows cart summary, customer name/phone form, handles price-change & unavailable-item alerts, and calls `createOrder()`.
- `pages/OrderTrackPage.jsx`: Shows order confirmation and listens to SSE for live status changes.
- `pages/StaffPage.jsx`: Kitchen dashboard listening to SSE (`new_order`, `order_updated`), status filter tabs, transition buttons, and sales summary.
- `pages/AdminPage.jsx`: Staff menu manager to create/edit/delete categories, items, availability toggles, and add-ons.

---

## 3. Common Interview Questions & Short Answers

**Q: What happens from clicking "Place Order" to saving in the database?**
1. `CartDrawer.jsx` sends `POST /api/orders` with `tableNumber`, customer info, `idempotencyKey`, `expectedTotal`, and item IDs (no prices).
2. `orderRoutes.js` validates inputs (`validateOrderInput`), checks `idempotencyKey` for duplicates, fetches live `MenuItem` and `Addon` prices from PostgreSQL via Prisma, and calculates the total in `buildOrderItemsAndTotal()`.
3. Inside `prisma.$transaction`, it saves `Order`, `OrderItem` (with price/name snapshots), and `OrderItemAddon`.
4. Finally, `notifyStaff("new_order", createdOrder)` pushes the order instantly to `/staff` via SSE.

**Q: Why did you store `itemName` and `unitPrice` on `OrderItem` instead of only linking `menuItemId`?**
- Because if an admin renames an item, changes its price, or deletes it next week, old orders must still show the exact name and price the customer actually paid.

**Q: What if two staff members click buttons on the same order at the same time?**
- Each `Order` has a `version` number. When staff click a button, the frontend sends that `version`. The backend runs `updateMany` where `id` AND `version` match. Only the first update succeeds (`count = 1`); the second gets `count = 0` and receives `409 Conflict`, telling the second screen to refresh.

**Q: How do you stop someone from viewing another customer's order by changing the URL?**
- Every order gets a random `accessToken` when created. `GET /api/orders/:orderNumber` checks `?token=<accessToken>` (unless `x-staff-key` is sent by staff). Without the token, the backend returns `403 Forbidden`.

**Q: Why did you choose Server-Sent Events (SSE) instead of WebSockets?**
- Updates only flow one way (server → browser) while actions go through normal REST APIs. SSE uses plain HTTP (`EventSource` in React + `res.write` in Express), needs zero extra packages, and reconnects automatically.
