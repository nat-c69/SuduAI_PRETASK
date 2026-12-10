import { describe, it, before, after, beforeEach } from 'mocha';
import assert from 'node:assert/strict';
import { createApp } from '../../src/app.js';
import { createAuthService } from '../../src/modules/auth/auth.service.js';
import { createOrderService } from '../../src/modules/orders/order.service.js';
import { toLocalIsoDate } from '../../src/modules/orders/priorityScorer.js';

const TEST_SECRET = 'integration-test-jwt-secret';

function addDaysIso(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toLocalIsoDate(d);
}

/** In-memory stand-in for the PostgreSQL `production_orders` repository. */
function createFakeOrderRepository() {
  let orders = [];
  let nextId = 1;
  return {
    reset() {
      orders = [];
      nextId = 1;
    },
    async findAll({ limit, offset, status = null }) {
      const filtered = status ? orders.filter((o) => o.status === status) : orders;
      const sorted = [...filtered].sort(
        (a, b) => a.dueDate.localeCompare(b.dueDate) || b.id - a.id,
      );
      return {
        items: sorted.slice(offset, offset + limit),
        total: sorted.length,
      };
    },
    async findById(id) {
      return orders.find((o) => o.id === id) ?? null;
    },
    async create(input) {
      const now = new Date().toISOString();
      const order = { id: nextId++, ...input, createdAt: now, updatedAt: now };
      orders.push(order);
      return order;
    },
    async update(id, { status, dueDate }) {
      // Mirrors the SQL guard: Completed orders are never updated.
      const order = orders.find((o) => o.id === id && o.status !== 'Completed');
      if (!order) return null;
      if (status !== undefined) order.status = status;
      if (dueDate !== undefined) order.dueDate = dueDate;
      order.updatedAt = new Date().toISOString();
      return order;
    },
  };
}

/** In-memory stand-in for the PostgreSQL `users` repository. */
function createFakeUserRepository() {
  let users = [];
  let nextId = 1;
  return {
    reset() {
      users = [];
      nextId = 1;
    },
    async findByUsername(username) {
      return users.find((u) => u.username.toLowerCase() === username.toLowerCase()) ?? null;
    },
    async create({ username, passwordHash }) {
      const user = { id: nextId++, username, passwordHash, createdAt: new Date().toISOString() };
      users.push(user);
      return { id: user.id, username: user.username, createdAt: user.createdAt };
    },
  };
}

describe('/api/auth & /api/orders HTTP Integration', () => {
  const orderRepo = createFakeOrderRepository();
  const userRepo = createFakeUserRepository();
  let server;
  let baseUrl;
  let authToken;

  const request = async (method, path, body, token = authToken) => {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await fetch(`${baseUrl}${path}`, {
      method,
      headers,
      body: typeof body === 'string' ? body : body && JSON.stringify(body),
    });
    return { status: res.status, body: await res.json() };
  };

  before(async () => {
    const authService = createAuthService({
      userRepository: userRepo,
      jwtSecret: TEST_SECRET,
    });
    const orderService = createOrderService(orderRepo);
    const app = createApp({ orderService, authService, jwtSecret: TEST_SECRET });

    await new Promise((resolve) => {
      server = app.listen(0, resolve);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
  });

  after(() => new Promise((resolve) => server.close(resolve)));

  beforeEach(async () => {
    orderRepo.reset();
    userRepo.reset();
    const reg = await request(
      'POST',
      '/api/auth/register',
      { username: 'manager', password: 'manager123' },
      null,
    );
    authToken = reg.body.data.token;
  });

  it('rejects unauthenticated access to /api/orders with 401 UNAUTHORIZED', async () => {
    const res = await request('GET', '/api/orders', undefined, null);
    assert.equal(res.status, 401);
    assert.equal(res.body.error.code, 'UNAUTHORIZED');
  });

  it('authenticates valid user via POST /api/auth/login and rejects wrong password', async () => {
    const ok = await request(
      'POST',
      '/api/auth/login',
      { username: 'manager', password: 'manager123' },
      null,
    );
    assert.equal(ok.status, 200);
    assert.ok(ok.body.data.token);
    assert.equal(ok.body.data.user.username, 'manager');

    const bad = await request(
      'POST',
      '/api/auth/login',
      { username: 'manager', password: 'wrongpassword' },
      null,
    );
    assert.equal(bad.status, 401);
  });

  it('GET returns an empty list with pagination meta initially', async () => {
    const res = await request('GET', '/api/orders');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, {
      data: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });
  });

  it('GET paginates and filters orders by status accurately', async () => {
    const created1 = await request('POST', '/api/orders', {
      productName: 'Part 1',
      quantity: 100,
      dueDate: addDaysIso(2),
    });
    await request('POST', '/api/orders', {
      productName: 'Part 2',
      quantity: 200,
      dueDate: addDaysIso(3),
    });
    await request('PATCH', `/api/orders/${created1.body.data.id}`, { status: 'In Progress' });

    const inProgressOnly = await request('GET', '/api/orders?status=In%20Progress');
    assert.equal(inProgressOnly.status, 200);
    assert.equal(inProgressOnly.body.meta.total, 1);
    assert.equal(inProgressOnly.body.data[0].productName, 'Part 1');
  });

  it('POST creates an order with Pending status, trimmed name, and AI priority score, and rejects past due dates', async () => {
    const res = await request('POST', '/api/orders', {
      productName: '  Steel Bracket  ',
      quantity: 1000,
      dueDate: addDaysIso(1),
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.data.productName, 'Steel Bracket');
    assert.equal(res.body.data.status, 'Pending');
    assert.equal(res.body.data.priority.label, 'Critical');

    const pastCreate = await request('POST', '/api/orders', {
      productName: 'Late Widget',
      quantity: 25,
      dueDate: addDaysIso(-1),
    });
    assert.equal(pastCreate.status, 400);
    assert.equal(pastCreate.body.error.code, 'VALIDATION_ERROR');
    assert.ok(pastCreate.body.error.details.dueDate);
  });

  it('PATCH moves status forward and reschedules active orders while blocking past dates', async () => {
    // Seed an existing order whose due date has since passed in the repository
    const seededOverdue = await orderRepo.create({
      productName: 'Gear',
      quantity: 50,
      dueDate: addDaysIso(-4),
      status: 'Pending',
    });
    const id = seededOverdue.id;

    const futureDate = addDaysIso(7);
    const rescheduled = await request('PATCH', `/api/orders/${id}`, { dueDate: futureDate });
    assert.equal(rescheduled.status, 200);
    assert.equal(rescheduled.body.data.dueDate, futureDate);

    const pastRes = await request('PATCH', `/api/orders/${id}`, { dueDate: addDaysIso(-1) });
    assert.equal(pastRes.status, 400);
    assert.ok(pastRes.body.error.details.dueDate);

    for (const status of ['In Progress', 'Completed']) {
      const res = await request('PATCH', `/api/orders/${id}`, { status });
      assert.equal(res.status, 200);
      assert.equal(res.body.data.status, status);
    }
  });

  it('PATCH rejects every change to a Completed order (read-only)', async () => {
    const created = await request('POST', '/api/orders', {
      productName: 'Finished Housing',
      quantity: 20,
      dueDate: addDaysIso(3),
    });
    const id = created.body.data.id;
    await request('PATCH', `/api/orders/${id}`, { status: 'Completed' });

    for (const body of [
      { status: 'Pending' },
      { status: 'In Progress' },
      { dueDate: addDaysIso(10) },
    ]) {
      const res = await request('PATCH', `/api/orders/${id}`, body);
      assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(body)}`);
      assert.equal(res.body.error.code, 'VALIDATION_ERROR');
      assert.match(res.body.error.message, /read-only/);
    }

    const list = await request('GET', '/api/orders?status=Completed');
    assert.equal(list.body.data[0].status, 'Completed');
  });

  it('PATCH returns 404 for a missing order and 400 for malformed JSON', async () => {
    const notFound = await request('PATCH', '/api/orders/999', { status: 'Completed' });
    assert.equal(notFound.status, 404);

    const badJson = await request('POST', '/api/orders', '{"productName":');
    assert.equal(badJson.status, 400);
    assert.equal(badJson.body.error.code, 'INVALID_JSON');
  });
});
