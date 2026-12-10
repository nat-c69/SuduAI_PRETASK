# Product Requirements Document: ERP Production Order Dashboard

**Status:** Approved v3 (Decisions finalized — see Section 10)  
**Target Stack:** Vue.js 3 + Pinia + Tailwind CSS (Frontend) · Node.js + Express (Backend API) · PostgreSQL (Database)  
**Language:** Plain JavaScript (ES Modules)  
**Primary Persona:** Manufacturing Manager  

---

## 1. Executive Summary & Problem Statement

Manufacturing managers need a fast, reliable single-page dashboard to track production orders, create new manufacturing jobs, and update order statuses as work progresses on the shop floor.

This document defines the requirements for the **Production Order Dashboard** module of an ERP platform. It pairs a streamlined user workflow with a **clean, scalable architecture** (Pinia state management, layered Express API, normalized PostgreSQL storage) so the module is easy to maintain today and straightforward to extend later.

### Objectives
- **Clear Operational Visibility:** Show all production orders in a responsive single-page dashboard with Order ID, Product Name, Quantity, Status, and Due Date.
- **Fast Order Entry & Status Updates:** Let managers create new orders and update order statuses with minimal clicks and immediate UI feedback.
- **Clean Code & Scalability:** Enforce separation of concerns (Vue components → Pinia store → API client; Express routes → controllers → services → repositories → PostgreSQL), input validation, and indexed database queries.

---

## 2. Scope

### In Scope (MVP)
- **Single-Page Dashboard (Vue 3 + Tailwind CSS + Pinia):**
  - Production orders table with columns: **Order ID**, **Product Name**, **Quantity**, **Status**, and **Due Date**.
  - **Create Production Order** form with **Product Name**, **Quantity** (numeric), and **Due Date** (date picker).
  - **Update Status** button on each order row (e.g., toggling between `Pending` and `In Progress`, and advancing to `Completed`).
  - Centralized state management via **Pinia** for loading, creating, updating, and error/loading states.
- **Backend API (Node.js + Express):**
  - `GET /api/orders` — Retrieve the list of production orders (with optional query support for scalability such as status filtering/sorting/pagination).
  - `POST /api/orders` — Validate and create a new production order.
  - `PATCH /api/orders/:id` — Validate and update an existing order's status.
- **Database (PostgreSQL):**
  - Persistent `production_orders` table with constraints, indexes, and SQL initialization/migration script.

### Out of Scope (Future Phases)
- Child manufacturing tasks/routing steps per order.
- Bill of Materials (BOM) and raw-material inventory reservation.
- Multi-user authentication / RBAC (structure remains ready to attach `user_id` later).
- Real-time WebSocket updates and Gantt scheduling.

---

## 3. Target Persona & Status Workflow

### Primary Persona: Manufacturing Manager
- Reviews upcoming and active production orders.
- Creates new production orders with target quantities and due dates.
- Updates order status as production starts, pauses, or finishes.

### Production Order Status Flow

```mermaid
stateDiagram-v2
    [*] --> Pending: Create Order
    Pending --> InProgress: Start
    InProgress --> Completed: Complete
    Completed --> [*]
```

> **Note:** The row button moves orders forward only (`Pending` → `In Progress` → `Completed`). `Completed` is terminal and strictly read-only on both the UI and the API.

---

## 4. Functional Requirements

### 4.1 Production Order List (Dashboard View)
- **FR-1.1:** Render a clean, responsive single-page dashboard displaying the list of production orders.
- **FR-1.2:** The orders table must display these columns:
  1. **Order ID** (e.g., `#1001` or `PO-0001`)
  2. **Product Name**
  3. **Quantity** (numeric)
  4. **Status** (color-coded badge: `Pending`, `In Progress`, `Completed`)
  5. **Due Date** (formatted clearly, with visual indicator if overdue and not `Completed`)
  6. **Actions** (button to update order status)
- **FR-1.3:** Show clear loading, empty-state, and error banners managed via the Pinia store.

### 4.2 Create Production Order Form
- **FR-2.1:** Provide a form on the dashboard (inline panel or modal) to create a new production order with:
  - **Product Name:** Required text input (trimmed, non-empty).
  - **Quantity:** Required numeric input (`integer >= 1`).
  - **Due Date:** Required native/styled date picker (`YYYY-MM-DD`).
- **FR-2.2:** New orders default to status `Pending` on creation.
- **FR-2.3:** Validate inputs client-side before submission and display server-side validation errors clearly if returned.
- **FR-2.4:** On successful creation (`201 Created`), update the Pinia store immediately and reset the form.

### 4.3 Update Order Status
- **FR-3.1:** Each order row provides a button to update the order's status (e.g., toggle between `Pending` and `In Progress`, plus an option/action to mark `Completed`).
- **FR-3.2:** Clicking the status action sends `PATCH /api/orders/:id` with the target status, disables the button while in flight to prevent duplicate requests, and updates the Pinia store upon success.

### 4.4 State Management (Pinia)
- **FR-4.1:** Centralize `orders`, `loading`, `submitting`, and `error` state in a `useOrdersStore` Pinia store.
- **FR-4.2:** Expose clean actions: `fetchOrders()`, `createOrder(payload)`, and `updateOrderStatus(id, status)` that call a dedicated API service module (keeping HTTP logic out of Vue components).

---

## 5. Non-Functional Requirements

- **Clean Code & Architecture (Plain JavaScript):**
  - Use **ES Modules** (`"type": "module"`), consistent formatting (Prettier/ESLint), and JSDoc comments for shared data shapes and service functions.
  - **Frontend:** Vue 3 `<script setup>` Composition API, Tailwind CSS utility styling, thin presentational components, and centralized Pinia store + API client.
  - **Backend:** Layered Express architecture (`routes` → `controllers` → `services` → `repositories`), centralized error-handling middleware, and input validation.
- **Scalability & Performance:**
  - Use a PostgreSQL connection pool (`pg.Pool`) with parameterized queries (`$1, $2, ...`) to prevent SQL injection and reuse DB connections.
  - Index `status`, `due_date`, and `created_at` columns in PostgreSQL so list queries stay fast as order volume grows.
  - Keep `GET /api/orders` ready for optional `status`, `limit`, and `offset`/`page` query parameters without breaking the simple default response.
- **Reliability:**
  - Graceful server shutdown closing the PostgreSQL pool cleanly.
  - Consistent JSON error responses and HTTP status codes (`200`, `201`, `400`, `404`, `500`).

---

## 6. System Architecture

```mermaid
flowchart LR
    User["Manufacturing Manager (Browser)"] --> VueApp["Vue 3 SPA (Tailwind CSS + Pinia)"]
    VueApp -->|"JSON over HTTP"| ExpressApp["Node.js + Express API"]
    ExpressApp --> Controller["Order Controller & Validation"]
    Controller --> Service["Order Service (Business Rules)"]
    Service --> Repo["Order Repository (Parameterized SQL)"]
    Repo -->|"pg Pool"| Postgres[("PostgreSQL Database")]
```

### Recommended Project Structure

```text
erp-production-dashboard/
├── frontend/                     # Vue 3 + Vite + Tailwind CSS + Pinia (Plain JS)
│   └── src/
│       ├── api/
│       │   └── ordersApi.js      # Fetch/Axios wrapper for /api/orders
│       ├── components/
│       │   ├── OrderForm.vue     # Create order form (Product Name, Quantity, Due Date)
│       │   ├── OrderTable.vue    # Orders table with status badge & update button
│       │   └── StatusBadge.vue   # Reusable status pill component
│       ├── stores/
│       │   └── ordersStore.js    # Pinia store for orders state & actions
│       ├── App.vue               # Single-page dashboard layout
│       └── main.js
├── backend/                      # Node.js + Express (Plain JS)
│   └── src/
│       ├── config/
│       │   ├── env.js            # Environment config validation
│       │   └── db.js             # PostgreSQL connection pool
│       ├── db/
│       │   ├── schema.sql        # Table definitions & indexes
│       │   └── seed.sql          # Sample production orders
│       ├── middleware/
│       │   └── errorHandler.js   # Centralized Express error handler
│       ├── modules/
│       │   └── orders/
│       │       ├── order.routes.js
│       │       ├── order.controller.js
│       │       ├── order.service.js
│       │       ├── order.repository.js
│       │       └── order.validator.js
│       ├── app.js                # Express app setup (CORS, JSON, routes)
│       └── server.js             # HTTP server entry point & graceful shutdown
└── docs/PRD.md
```

---

## 7. Database Design (PostgreSQL)

### Entity-Relationship Diagram

```mermaid
erDiagram
    PRODUCTION_ORDERS {
        serial id PK
        varchar product_name
        integer quantity
        varchar status
        date due_date
        timestamptz created_at
        timestamptz updated_at
    }
```

### Proposed Table Definition (`production_orders`)
```sql
CREATE TABLE IF NOT EXISTS production_orders (
  id SERIAL PRIMARY KEY,
  product_name VARCHAR(255) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  status VARCHAR(32) NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Pending', 'In Progress', 'Completed')),
  due_date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_production_orders_status
  ON production_orders (status);

CREATE INDEX IF NOT EXISTS idx_production_orders_due_date
  ON production_orders (due_date);
```

---

## 8. REST API Specification

Base URL: `/api`

### 1. `GET /api/orders`
Retrieve all production orders (ordered by `due_date ASC, id DESC` by default).
- **Response (`200 OK`):**
```json
{
  "data": [
    {
      "id": 1,
      "productName": "CNC Aluminum Housing",
      "quantity": 250,
      "status": "Pending",
      "dueDate": "2026-12-15",
      "createdAt": "2026-12-07T08:00:00.000Z",
      "updatedAt": "2026-12-07T08:00:00.000Z"
    }
  ]
}
```

### 2. `POST /api/orders`
Create a new production order.
- **Request Body:**
```json
{
  "productName": "CNC Aluminum Housing",
  "quantity": 250,
  "dueDate": "2026-12-15"
}
```
- **Validation Rules:**
  - `productName`: non-empty string (max 255 chars)
  - `quantity`: positive integer (`>= 1`)
  - `dueDate`: valid `YYYY-MM-DD` date string
- **Response (`201 Created`):** Returns `{ "data": { ...createdOrder } }`.
- **Error (`400 Bad Request`):** Returns structured validation error details.

### 3. `PATCH /api/orders/:id`
Update the status of an existing production order.
- **Request Body:**
```json
{
  "status": "In Progress"
}
```
- **Validation Rules:**
  - `:id`: valid positive integer
  - `status`: one of `'Pending'`, `'In Progress'`, `'Completed'`
- **Response (`200 OK`):** Returns `{ "data": { ...updatedOrder } }`.
- **Errors:** `400 Bad Request` (invalid ID/status), `404 Not Found` (order does not exist).

### Standard Error Response Format
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Quantity must be a positive integer."
  }
}
```

---

## 9. Implementation Milestones

1. **Milestone 1 — Project & Database Setup:**
   - Initialize `backend/` (Express + `pg`) and `frontend/` (Vue 3 + Vite + Tailwind CSS + Pinia).
   - Add `schema.sql`, `seed.sql`, and a Node `db:init` script targeting the local PostgreSQL install.
2. **Milestone 2 — Backend API:**
   - Implement layered `orders` module (`routes`, `controller`, `service`, `repository`, `validator`) and centralized error handler.
   - Verify `GET /api/orders`, `POST /api/orders`, and `PATCH /api/orders/:id` with tests.
3. **Milestone 3 — Frontend Dashboard:**
   - Implement `ordersApi.js`, `ordersStore.js` (Pinia), `OrderForm.vue`, `OrderTable.vue`, `StatusBadge.vue`, and `App.vue`.
4. **Milestone 4 — Verification & Documentation:**
   - Verify end-to-end flows (create order, persist in PostgreSQL, update status, reload persistence) and add setup instructions in `README.md`.

---

## 10. Decisions (Finalized)

1. **PostgreSQL Query Layer:** Plain `pg` (`node-postgres`) with parameterized SQL and plain `.sql` schema/seed files (the simplest option, with no ORM).
2. **Status Button Behavior:** A single button per row moves the order forward: `Pending` → `In Progress` → `Completed`. *(Updated: "Reopen" was removed; `Completed` is now strictly read-only.)*
3. **Order ID Format:** Auto-incrementing integer `id` in the database, displayed as `P01`, `P02`, … (`P100` and beyond once past 99).
4. **Dashboard Extras:** None. The page has only the create form and the orders table.
5. **Local Database:** The user's locally installed PostgreSQL is used, with no Docker. A Node script (`npm run db:init`) creates the database if it is missing, then applies the schema and seeds it, so `psql` is not needed.
