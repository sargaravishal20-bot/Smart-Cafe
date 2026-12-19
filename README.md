# Smart Cafe Ordering & Kitchen Management System

A full-stack café ordering application where customers scan a table QR code to browse the menu, customize items with add-ons and notes, and place orders without logging in—while kitchen staff receive orders and update preparation statuses in real time.

## Live URLs
- **Frontend (Vercel)**: https://smart-cafe-rho.vercel.app
- **Backend API (Render)**: https://smart-cafe-backend-i722.onrender.com
- **Swagger API Docs**: https://smart-cafe-backend-i722.onrender.com/api/docs
- **GitHub Repository**: https://github.com/sargaravishal20-bot/Smart-Cafe

## Tech Stack
- **Frontend**: React 18, React Router, Vite, `qrcode.react`
- **Backend**: Node.js, Express.js, Server-Sent Events (SSE), Swagger (`swagger-ui-express`)
- **Database & ORM**: PostgreSQL (Supabase or Neon) with Prisma ORM

## Project Structure
```text
smart-cafe/
├── backend/          # Express REST API, Prisma schema, seed script, unit tests
├── frontend/         # React customer menu, table QRs, staff dashboard, menu admin
├── DECISIONS.md      # Technical decisions & edge-case handling
├── INTERVIEW_GUIDE.md# Simple line-by-line guide to all connections & flows
└── README.md
```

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

## Local Setup & Running

### 1. Backend Setup
1. Navigate to the backend folder and install packages:
   ```bash
   cd backend
   npm install
   ```
2. Copy `.env.example` to `.env` and add your Supabase or Neon PostgreSQL `DATABASE_URL`:
   ```bash
   cp .env.example .env
   ```
3. Push the Prisma schema to PostgreSQL and seed sample tables, categories, and menu items:
   ```bash
   npx prisma generate
   npx prisma db push
   npm run prisma:seed
   ```
4. Start the backend server:
   ```bash
   npm run dev
   ```
   - API runs on `http://localhost:5000`
   - Swagger API Docs available at `http://localhost:5000/api/docs`

### 2. Run Backend Tests
```bash
cd backend
npm test
```

### 3. Frontend Setup
1. Navigate to the frontend folder and install packages:
   ```bash
   cd frontend
   npm install
   ```
2. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
3. Start the Vite dev server:
   ```bash
   npm run dev
   ```
   - Frontend runs on `http://localhost:5173`

## Key Features & URLs
- **Table QR Codes (`/`)**: Generates scannable QR codes for Tables `T1`–`T6`.
- **Customer Menu (`/menu?table=T1`)**: Search, category & Veg/Non-Veg filter, price sort, add-on customization, special notes, cart & checkout.
- **Order Tracker (`/order/:orderNumber?token=...`)**: Live SSE order status updates (`PENDING` → `PREPARING` → `READY` → `COMPLETED`).
- **Staff Kitchen Dashboard (`/staff`)**: Protected by Staff Passcode (`cafe-staff-123` via `STAFF_API_KEY`). Real-time incoming orders via SSE, 3-column Kitchen Display Board with live timers, transition buttons, conflict detection, and sales summary.
- **Menu Admin (`/admin`)**: Protected by Staff Passcode (`cafe-staff-123` via `STAFF_API_KEY`). Create/edit/delete categories, menu items, availability toggles, and add-ons.

## Deployment Guide
1. **Database**: Create a PostgreSQL database on [Neon](https://neon.tech) or [Supabase](https://supabase.com) and copy the connection string.
2. **Backend (Render / Railway)**:
   - Set root directory to `backend`
   - Build command: `npm install && npx prisma generate && npx prisma db push`
   - Start command: `npm start`
   - Env vars: `DATABASE_URL`, `CLIENT_URL` (your Vercel URL), `STAFF_API_KEY`
3. **Frontend (Vercel)**:
   - Set root directory to `frontend`
   - Build command: `npm run build`, Output directory: `dist`
   - Env var: `VITE_API_URL` (your Render/Railway backend URL)
