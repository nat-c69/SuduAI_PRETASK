## Production Order Dashboard
A single-page ERP dashboard where manufacturing managers can sign in, view, prioritize, filter, create, reschedule, and update production orders.

| Layer    | Tech                                                            |
| -------- | --------------------------------------------------------------- |
| Frontend | Vue 3, Pinia, Tailwind CSS, Vite                                |
| Backend  | Node.js, Express, `pg` (`node-postgres`), HS256 JWT + `bcrypt`  |
| Database | PostgreSQL (local install: `users` & `production_orders`)       |

All code is plain JavaScript (ES Modules). See [docs/PRD.md](docs/PRD.md) for product requirements.

## SET UP GUIDE
# 1. Set up backend
```bash
cd backend
npm install
```
Update `PGPASSWORD` to your local DB password

Create DB
```bash
npm run db:init 
```

Run the API:
```bash
npm run dev
```

# 2. SET UP FRONTEND

In the second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the localhost link in terminal

## TECHNICAL CHOICES
# Frontend tech: Vue 3, Pinia, Tailwind CSS, Vite 
Vite is used here to make frontend development faster and helps prepare the application for deployment to Vercel. 
Tailwind CSS is used to help make clean UI and responsive layouts without maintaining seperate CSS files  

# Backend Tech: Node.js, Express.js, bcrypt, HS256 JWT
bcrypt is used to help salt and hash passwords for the users
HS256 JWT is used to avoid unnecessary third party auth dependencies

# Database: PostgreSql
Used postgresql because it provides strict schema level constraints like CHECK constraints for validating quantities and statuses, and UNIQUE constraints for preventing duplicate usernames. This is important for an ERP system, as it help maintain data integrity and prevent invalid records from being stored in the database

# Deployment: Vercel for frontend and Render for backend and DB

## ARCHITECTURE OVERVIEW
![Architecture diagram](diagram.png)

## approach to scalability and potential improvements
Server-Side Pagination: GET /api/orders enforces bounded page sizes `(LIMIT/OFFSET, default 20, max 100)` and executes the page query and COUNT(*) in parallel, keeping payloads small regardless of total order history.

Query Aligned Composite index: Pagination alone only shrinks what leaves the database. without the right index, SQL still has to do heavy work internally to figure out which 20 rows come first. This lets PostgreSQL can read paginated pages already in sorted order directly from the index without sorting thousands of rows in memory.

# Potential Improvment:
Caching mechanism like Redis could be used to temporarily store frequently accessed data. This reduces unnecessary database queries, improve response times, and minimise database workload.

## HOW THIS FEATURE ALIGNS WITH SUDU AI 
THis feature gives manufacturing managers one self organizing workspace, replacing daily spreadsheets and manually calculated order priorities. Rather than figuring out manually on which order to deliver first, managers can rely on the AI-driven priority scores that factor in both delivery deadlines and batch size. Daily tasks take only seconds, whether that's entering a new order, filtering current work, moving an order from pending to complete with one click or changing a due date when schedules shift. Built-in protections stop users from scheduling dates in the past or accidentally altering finished orders. With sorting, tracking and validation handled automatically, managers can devote their attention to other important tasks. 

## Testing Strategy

```bash
# Backend (Mocha)
cd backend
npm test

# Frontend (Vitest + Vue Test Utils)
cd frontend
npm test   
```

1. Backend Tests 
    `order.service.test.js` (Order Creation): Uses a stub repository with `createOrderService` to verify that newly created orders default to `'Pending'` status, persist the expected fields, and return an attached AI priority score.
   `order.validator.test.js` (Input Validation): Tests `validateCreateOrder` (trimming product names, rejecting blank/overlong names, invalid quantities, malformed/past dates, and aggregating multi-field errors), `validateOrderId`, `validateUpdateOrder` / `validateUpdateStatus`, and `validateListOrdersQuery`.

2. Frontend Test 
  `OrderTable.test.js` (Order List Rendering): Mounts `OrderTable.vue` to verify rendering the production order list—formatted Order IDs, product names, quantities, AI priority and status badges, `(late)` indicator on overdue completed orders, and blank action cells on completed rows.



## FEATURES
JWT Authentication (`users` table): Password hashing and verification using `bcrypt` (`bcrypt.hash` / `bcrypt.compare` with 10 salt rounds) and signed HS256 Bearer JWTs protecting all `/api/orders` endpoints. 

Orders Table & Server-Side Pagination:Displays Order ID, Product Name, quantity, AI Priority, Status, and Due date (active overdue dates highlighted in red) Overdue completed orders display `(late)` beside the date.

Mock AI-Driven Priority Score: Combines due-date urgency (`0–65` pts) and batch quantity weight (`0–35` pts)

Status Filter Bar: Filters orders across `All`, `Pending`, `In Progress`, and `Completed`

Due-Date Rescheduling: Any non-completed order (`Pending` or `In Progress`, whether overdue or upcoming) can be rescheduled inline to today or a future date. Completed orders are blocked from rescheduling.


## AI USAGE

Used AI to generate initial boilerplate code and testings. Modified for scalability (query composite index and server side pagination) and add in additional features(user password hashing, status filter, modfied orders past due date). 

Prompt1:
Before building the app, help me create a Product Requirements Document. 
I want to create a Production Order Dashboard  for a ERP platform. This dashboard allows manufacturing managers to view, create, and update production orders, which are critical to tracking manufacturing tasks. The feature should include a frontend interface, a backend API, and basic database integration, with a focus on clean code, scalability. The frontend will use vue.js, backend using node.js and PostgreSql for database

Prompt2:
Make adjustments for the requirements:
Frontend:
1. Build a single-page dashboard using Vue.js (Vue 3 preferred)
2.  Display a list of production orders with columns: Order ID, Product Name, Quantity, Status (e.g., “Pending,” “In Progress,” “Completed”), and Due Date.
3.  Include a form to create a new production order with fields for Product Name, Quantity (numeric), and Due Date (date picker).
4. Add a button to update the status of an existing order (e.g., toggle between “Pending” and “In Progress”).
5.   Use Vuex or Pinia for state management to handle order data.
6. Include error handling

Backend:
  - Implement the following endpoints:
   - GET /api/orders: Retrieve a list of production orders.
   - POST /api/orders: Create a new production order.
   - PATCH /api/orders/:id: Update the status of an existing order.

Prompt3:
- Write two unit tests for the backend (e.g., testing order creation and validation) using Mocha Framework.
- Optionally, include one frontend test (e.g., rendering the order list) using Vue Test Utils or similar.

Prompt4:
I want to add some new features, make a plan for me to check first before building:
- Add basic authentication (e.g., JWT-based) to secure the API endpoints.
- Implement a simple AI-driven feature, like a mock “priority score” for orders based on Quantity and Due Date (e.g., higher quantity and closer due date = higher priority).

Prompt5:
Make the deployment code edits for Vercel and Render. And guide me on how to deploy on both of those hosting platforms