import { describe, it } from 'mocha';
import assert from 'node:assert/strict';
import { createOrderService } from '../../src/modules/orders/order.service.js';

describe('Order Service — Order Creation (Unit)', () => {
  const fixedNow = () => new Date(2026, 11, 9); // Local Dec 9, 2026

  it('creates an order with default "Pending" status and attaches AI priority score', async () => {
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
    assert.equal(created.id, 1);
    assert.equal(created.status, 'Pending');
    assert.ok(typeof created.priority?.score === 'number');
    assert.ok(created.priority?.label);
  });
});
