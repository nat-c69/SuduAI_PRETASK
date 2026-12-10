## Production Order Dashboard

# Setup guide

A single-page ERP dashboard where manufacturing managers can sign in, view, prioritize, filter, create, reschedule, and update production orders.

| Layer    | Tech                                                            |
| -------- | --------------------------------------------------------------- |
| Frontend | Vue 3, Pinia, Tailwind CSS, Vite                                |
| Backend  | Node.js, Express, `pg` (`node-postgres`), HS256 JWT + `bcrypt`  |
| Database | PostgreSQL (local install: `users` & `production_orders`)       |

All code is plain JavaScript (ES Modules). See [docs/PRD.md](docs/PRD.md) for product requirements.

---

# Prerequisites

- Node.js 20+
- PostgreSQL running locally

## 1. Set up the backend

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Open `backend/.env` and set `PGPASSWORD` (and `PGDATABASE`, e.g. `suduai`, plus `JWT_SECRET`).

Create/update the tables (`users` and `production_orders`), composite indexes, and seeded sample data (this does **not** require `psql`):

```powershell
npm run db:init      # applies schema + seeds default "manager" user and sample orders
# or: npm run db:schema   (schema & indexes only, no sample rows)
```

> **Default seeded login:** username `manager` · password `manager123` (you can also register new accounts directly from the **Create Account** tab on the login card).

Start the API (runs on http://localhost:3000):

```powershell
npm run dev
```

## 2. Set up the frontend

In a second terminal:

```powershell
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. Vite forwards `/api/*` requests to `http://localhost:3000`.

## 3. Run the tests

```powershell
# Backend (Mocha)
cd backend
npm run test:unit   # Isolated unit tests (auth, AI priority scorer, validator, service)
npm test            # All backend tests (unit + Express HTTP integration)

# Frontend (Vitest + Vue Test Utils)
cd ../frontend
npm test            # Order list rendering test (OrderTable.test.js)
```

---

## Features

- **JWT Authentication (`users` table):** Password hashing and verification using `bcrypt` (`bcrypt.hash` / `bcrypt.compare` with 10 salt rounds) and signed HS256 Bearer JWTs protecting all `/api/orders` endpoints. Supports both Sign In and Create Account.
- **Orders Table & Server-Side Pagination:** Displays Order ID (`P01`, `P02`, …), Product Name, Quantity, AI Priority, Status, and Due Date (active overdue dates highlighted in red; overdue completed orders display `(late)` beside the date), backed by `LIMIT/OFFSET` pagination and composite B-Tree indexes.
- **Mock AI-Driven Priority Score (`0–100`):** Combines due-date urgency (`0–65` pts) and logarithmic batch quantity weight (`0–35` pts) into a `Critical` / `High` / `Medium` / `Low` badge with a hover explanation tooltip. Completed orders score `0 · Low`.
- **Status Filter Bar:** Filters orders server-side across `All`, `Pending`, `In Progress`, and `Completed` while keeping pagination counts accurate.
- **Due-Date Rescheduling:** Any non-completed order (`Pending` or `In Progress`, whether overdue or upcoming) can be rescheduled inline to today or a future date (`dueDate >= today`). Completed orders are blocked from rescheduling.
- **Forward-Only Status Lifecycle:** Each order moves `Pending → In Progress → Completed` (*Start*, *Complete*). `Completed` is a terminal, **read-only** status: the UI shows no actions for it, and the API rejects any status or due-date change with `400 VALIDATION_ERROR` (the SQL `UPDATE` also skips completed rows to block concurrent edits).
- **Auto-Load After Sign In:** Orders load automatically on sign in, account creation, or page reload with a saved session — no Refresh click needed.

---

## API

All `/api/orders` endpoints require `Authorization: Bearer <token>`.

| Method  | Endpoint             | Query / Body                                              | Success |
| ------- | -------------------- | --------------------------------------------------------- | ------- |
| `POST`  | `/api/auth/register` | `{ username, password }`                                  | `201 { data: { token, user } }` |
| `POST`  | `/api/auth/login`    | `{ username, password }`                                  | `200 { data: { token, user } }` |
| `GET`   | `/api/orders`        | `?page=1&limit=20&status=Pending` (optional, max 100)     | `200 { data: Order[], meta: { page, limit, total, totalPages } }` |
| `POST`  | `/api/orders`        | `{ productName, quantity, dueDate }` (`dueDate >= today`) | `201 { data: Order }` |
| `PATCH` | `/api/orders/:id`    | `{ status? }` and/or `{ dueDate? }` (`dueDate >= today`)  | `200 { data: Order }` |

Errors use a consistent envelope: `{ "error": { "code", "message", "details"? } }` (`400`, `401`, `404`, `409`, `500`).

---

## Testing Strategy

The project uses a **three-layer testing pyramid** built around dependency injection (`createAuthService`, `createOrderService`, and `createApp`). Every automated test runs deterministically in memory in under a second without requiring a live PostgreSQL connection or mutating local data.

1. **Backend Unit Tests (`backend/tests/unit/`, Mocha + `node:assert/strict`)**
   - **`auth.test.js`:** Tests `bcrypt` password hashing and `bcrypt.compare` verification (including verifying the seeded `manager123` bcrypt hash), HS256 JWT signing/expiry/tamper rejection, `authService` registration/login/duplicate detection, and `requireAuth` Bearer middleware.
   - **`priorityScorer.test.js`:** Verifies completed orders score `0`, overdue high-volume orders score `Critical`, and urgency/quantity monotonicity holds.
   - **`order.validator.test.js`:** Tests `validateCreateOrder`, `validateUpdateOrder` (rejecting dates earlier than today), `validateOrderId`, and `validateListOrdersQuery` (pagination bounds and status filter values).
   - **`order.service.test.js`:** Uses stub repositories to test default `'Pending'` creation, AI priority attachment, filtered pagination math, and rescheduling business rules (allowing any non-completed order while blocking `'Completed'` orders and past dates).

2. **Backend API Integration Tests (`backend/tests/integration/orders.api.test.js`, Mocha)**
   - Boots the Express app with in-memory user and order repositories, verifying `401` enforcement on `/api/orders`, registration/login flows, filtered pagination, AI priority payloads, status cycling, and rescheduling rules over HTTP.

3. **Frontend Component Test (`frontend/tests/OrderTable.test.js`, Vitest + `@vue/test-utils` + `happy-dom`)**
   - **`OrderTable.test.js`:** Mounts `OrderTable.vue` to verify rendering the production order list—formatted Order IDs (`P01`…), product names, quantities, AI priority badges, status badges, `(late)` indicator on overdue completed orders (including when an overdue order transitions to `Completed`), and blank action cells on completed rows.

*Trade-off:* Stub/in-memory repositories keep unit and CI tests fast and self-contained; database-level integrity (`UNIQUE` username constraint, `CHECK (quantity > 0)`, status enum check, and composite pagination/filter indexes) is enforced in `backend/src/db/schema.sql`.
