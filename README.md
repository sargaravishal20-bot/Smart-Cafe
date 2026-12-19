# Smart Cafe — QR Table Ordering & Kitchen Management System

[![PostgreSQL + Prisma](https://img.shields.io/badge/Database-PostgreSQL%20%2B%20Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![React + Vite](https://img.shields.io/badge/Frontend-React%20%2B%20Vite-083B0B?style=for-the-badge&logo=react&logoColor=white)](https://react.dev/)
[![Swagger Docs](https://img.shields.io/badge/API%20Docs-OpenAPI%203.0-85EA2D?style=for-the-badge&logo=swagger&logoColor=black)](https://smart-cafe-backend-i722.onrender.com/api/docs)
[![Docker Ready](https://img.shields.io/badge/Docker-Compose%20Ready-2496ED?style=for-the-badge&logo=docker&logoColor=white)](docker-compose.yml)

A full-stack café ordering and kitchen management system built with **React, Node.js, Express, PostgreSQL, and Prisma ORM**. Customers scan a table QR code to browse the menu, customize items with add-ons and prep notes, and place orders without creating an account—while kitchen staff receive tickets and update order statuses in real time via Server-Sent Events (SSE).

---

## Live Deployments & API Documentation

| Service | Platform | Live URL |
| :--- | :--- | :--- |
| **Frontend Application** | Vercel | [https://smart-cafe-rho.vercel.app](https://smart-cafe-rho.vercel.app) |
| **Backend API** | Render | [https://smart-cafe-backend-i722.onrender.com](https://smart-cafe-backend-i722.onrender.com) |
| **Swagger OpenAPI Docs** | Render / Express | [https://smart-cafe-backend-i722.onrender.com/api/docs](https://smart-cafe-backend-i722.onrender.com/api/docs) |
| **Health Check** | Render / Express | [https://smart-cafe-backend-i722.onrender.com/api/health](https://smart-cafe-backend-i722.onrender.com/api/health) |

> **Demo Staff Passcode (`/staff` and `/admin`)**: `cafe-staff-123` (configured via `STAFF_API_KEY`)

---

## Screenshots

### 1. Landing Hero & QR Table Hub
![Smart Cafe Home Hero](docs/screenshots/home-hero.png)

### 2. Customer Menu (Filters, Grid/List Switcher & Add-ons)
![Customer Menu](docs/screenshots/customer-menu.png)

### 3. Staff Kitchen Display (3-Column KDS, Table Codes & Customer Summary)
![Staff Kitchen Dashboard](docs/screenshots/staff-dashboard.png)

### 4. Interactive Swagger / OpenAPI Documentation (`/api/docs`)
![Swagger API Docs](docs/screenshots/swagger-docs.png)

---

## Key Features

### Customer Experience (`/`, `/menu`, `/order/:orderNumber`)
- **Zero-Login Table Ordering**: Scan any table QR (`T1`–`T6`) to open the menu tagged with that table and its 4-digit Table Code.
- **Search, Filter, Sort & View Toggle**: Search by dish name/description, filter by category and Veg/Non-Veg, sort by price, and switch between **Grid** and **List** views.
- **Item Customization & Cart**: Add optional add-ons, write item-level special notes (`"less sugar"`), adjust quantities, and review live subtotals.
- **Live Order Tracking & Printable Receipt**: Real-time SSE progress bar (`PENDING → PREPARING → READY → COMPLETED`), estimated prep time, and print-friendly receipt.

### Staff & Admin Portals (`/staff`, `/admin`)
- **Passcode Protected Portal**: Customer navigation stays separated; `/staff` and `/admin` verify the staff passcode against the backend `STAFF_API_KEY`.
- **3-Column Kitchen Display Board (KDS)**: Real-time incoming tickets via SSE with live running timers, invalid-transition enforcement, optimistic locking (`version`) against concurrent staff updates, and high-value `"Verify at Table"` flags.
- **Customer Insights & Anti-Prank Controls**: View customer order counts and total spend, and rotate any table's 4-digit verification code in 1 click.
- **Menu Management (`/admin`)**: Create, edit, enable/disable, and delete categories, menu items, and add-ons while keeping past order receipts intact.

### Backend Resilience & Edge Cases (Details in [DECISIONS.md](DECISIONS.md))
- **Server-Calculated Totals**: Frontend prices are never trusted; totals are computed strictly from live PostgreSQL records.
- **Price Change & Unavailability Checks**: Detects mid-checkout price changes (`409 PRICE_CHANGED`) and unavailable items (`400 ITEM_UNAVAILABLE`).
- **Idempotency & Anti-Spam**: Prevents duplicate orders on slow connections (`idempotencyKey`), rejects dummy names/phone numbers, and caps active orders per table (`MAX_ACTIVE_ORDERS_PER_TABLE = 3`).
- **Order Privacy**: Customer order lookups require the unique per-order `accessToken` generated at checkout.

---

## Project Structure
```text
smart-cafe/
├── backend/            # Express API, Prisma schema, seed script, Dockerfile, unit tests
├── frontend/           # React + Vite frontend, Vercel rewrite config, Dockerfile
├── docs/screenshots/   # Application screenshots
├── DECISIONS.md        # Technical & business-logic decisions
├── docker-compose.yml  # Local full-stack Docker setup (Postgres + Backend + Frontend)
├── render.yaml         # Render deployment blueprint
└── README.md
```

---

## Database ER Diagram
```mermaid
erDiagram
    CafeTable ||--o{ Order : "has"
    Category ||--o{ MenuItem : "contains"
    MenuItem ||--o{ Addon : "offers"
    Order ||--|{ OrderItem : "includes"
    OrderItem ||--o{ OrderItemAddon : "has"
    MenuItem o|--o{ OrderItem : "optional ref (SetNull)"
    Addon o|--o{ OrderItemAddon : "optional ref (SetNull)"
```

---

## Local Setup & Running

### Option A: Run Locally with Node.js

1. **Backend**:
   ```bash
   cd backend
   npm install
   cp .env.example .env   # Add your PostgreSQL DATABASE_URL
   npx prisma generate
   npx prisma db push
   npm run prisma:seed
   npm run dev
   ```
   - Runs at `http://localhost:5000` (Swagger at `http://localhost:5000/api/docs`).

2. **Run Backend Unit Tests**:
   ```bash
   cd backend
   npm test
   ```

3. **Frontend**:
   ```bash
   cd frontend
   npm install
   cp .env.example .env
   npm run dev
   ```
   - Runs at `http://localhost:5173`.

### Option B: Run with Docker Compose
```bash
docker compose up --build
```
Then push schema & seed into the container database:
```bash
docker compose exec backend npx prisma db push
docker compose exec backend npm run prisma:seed
```
