import { describe, it } from 'mocha';
import assert from 'node:assert/strict';
import { AppError } from '../../src/utils/AppError.js';
import { createOrderService } from '../../src/modules/orders/order.service.js';

describe('Order Service (Unit)', () => {
  const fixedNow = () => new Date(2026, 11, 9); // Local Dec 9, 2026

  describe('createOrder', () => {
    it('assigns default "Pending" status and attaches AI priority score', async () => {
      let capturedArgs = null;
      const stubRepo = {
        async create(args) {
          capturedArgs = args;
          return {
            id: 1,
            ...args,
            createdAt: '2026-12-09T00:00:00.000Z',
            updatedAt: '2026-12-09T00:00:00.000Z',
          };
        },
      };

      const service = createOrderService(stubRepo, { now: fixedNow });
      const created = await service.createOrder({
        productName: 'Hydraulic Pump Assembly',
        quantity: 40,
        dueDate: '2026-12-25',
      });

      assert.deepEqual(capturedArgs, {
        productName: 'Hydraulic Pump Assembly',
        quantity: 40,
        dueDate: '2026-12-25',
        status: 'Pending',
      });
      assert.equal(created.status, 'Pending');
      assert.ok(typeof created.priority?.score === 'number');
      assert.ok(created.priority?.label);
    });
  });

  describe('listOrders', () => {
    it('forwards status filter, calculates offset/totalPages, and attaches priority scores', async () => {
      let capturedQuery = null;
      const sampleItems = [
        {
          id: 21,
          productName: 'Control Panel PCB',
          quantity: 500,
          status: 'Pending',
          dueDate: '2026-12-10',
        },
      ];
      const stubRepo = {
        async findAll(query) {
          capturedQuery = query;
          return { items: sampleItems, total: 45 };
        },
      };

      const service = createOrderService(stubRepo, { now: fixedNow });
      const result = await service.listOrders({ page: 3, limit: 20, status: 'Pending' });

      assert.deepEqual(capturedQuery, { limit: 20, offset: 40, status: 'Pending' });
      assert.equal(result.data[0].priority.label, 'Critical');
      assert.deepEqual(result.meta, {
        page: 3,
        limit: 20,
        total: 45,
        totalPages: 3,
      });
    });

    it('returns totalPages=0 when the repository is empty', async () => {
      const stubRepo = {
        async findAll() {
          return { items: [], total: 0 };
        },
      };

      const service = createOrderService(stubRepo, { now: fixedNow });
      const result = await service.listOrders({ page: 1, limit: 20 });

      assert.deepEqual(result, {
        data: [],
        meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
      });
    });
  });

  describe('updateOrder (status & rescheduling)', () => {
    it('allows rescheduling any non-completed order (both overdue and non-overdue) to >= today', async () => {
      const records = new Map([
        [1, { id: 1, productName: 'Overdue Part', quantity: 100, status: 'Pending', dueDate: '2026-12-01' }],
        [2, { id: 2, productName: 'Upcoming Part', quantity: 100, status: 'In Progress', dueDate: '2026-12-15' }],
      ]);

      const stubRepo = {
        async findById(id) {
          return records.get(id) ?? null;
        },
        async update(id, fields) {
          const item = records.get(id);
          if (!item) return null;
          const next = { ...item, ...fields };
          records.set(id, next);
          return next;
        },
      };

      const service = createOrderService(stubRepo, { now: fixedNow });

      const rescheduledOverdue = await service.updateOrder(1, { dueDate: '2026-12-09' });
      assert.equal(rescheduledOverdue.dueDate, '2026-12-09');

      const rescheduledFuture = await service.updateOrder(2, { dueDate: '2026-12-28' });
      assert.equal(rescheduledFuture.dueDate, '2026-12-28');
    });

    it('rejects any change to Completed orders (read-only) and dates earlier than today', async () => {
      let updateCalls = 0;
      const stubRepo = {
        async findById(id) {
          if (id === 10) {
            return { id: 10, productName: 'Done Part', quantity: 50, status: 'Completed', dueDate: '2026-12-01' };
          }
          return { id: 11, productName: 'Active Part', quantity: 50, status: 'Pending', dueDate: '2026-12-10' };
        },
        async update(id, fields) {
          updateCalls += 1;
          return { id, ...fields };
        },
      };

      const service = createOrderService(stubRepo, { now: fixedNow });

      for (const patch of [{ dueDate: '2026-12-20' }, { status: 'Pending' }, { status: 'In Progress' }]) {
        await assert.rejects(
          () => service.updateOrder(10, patch),
          (err) => err instanceof AppError && err.status === 400 && /read-only/.test(err.message),
        );
      }
      assert.equal(updateCalls, 0, 'repository must not be called for Completed orders');

      await assert.rejects(
        () => service.updateOrder(11, { dueDate: '2026-12-08' }),
        (err) => err instanceof AppError && err.status === 400 && Boolean(err.details?.dueDate),
      );
    });

    it('rejects the update when the order is completed concurrently (repository guard returns null)', async () => {
      const stubRepo = {
        async findById(id) {
          return { id, productName: 'Racing Part', quantity: 5, status: 'In Progress', dueDate: '2026-12-12' };
        },
        async update() {
          return null;
        },
      };

      const service = createOrderService(stubRepo, { now: fixedNow });
      await assert.rejects(
        () => service.updateOrder(5, { status: 'Completed' }),
        (err) => err instanceof AppError && err.status === 400 && /read-only/.test(err.message),
      );
    });

    it('throws 404 NOT_FOUND AppError when the order does not exist', async () => {
      const stubRepo = {
        async findById() {
          return null;
        },
        async update() {
          return null;
        },
      };

      const service = createOrderService(stubRepo, { now: fixedNow });

      await assert.rejects(
        () => service.updateOrder(999, { status: 'Completed' }),
        (err) => err instanceof AppError && err.status === 404 && err.code === 'NOT_FOUND',
      );
    });
  });
});
