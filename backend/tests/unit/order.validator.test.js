import { describe, it } from 'mocha';
import assert from 'node:assert/strict';
import { AppError } from '../../src/utils/AppError.js';
import {
  validateCreateOrder,
  validateListOrdersQuery,
  validateOrderId,
  validateUpdateOrder,
  validateUpdateStatus,
} from '../../src/modules/orders/order.validator.js';

describe('Order Validator (Unit)', () => {
  describe('validateCreateOrder', () => {
    const refNow = new Date(2026, 11, 10); // Local Dec 10, 2026

    it('accepts valid input (due today or future) and trims surrounding whitespace from productName', () => {
      const result = validateCreateOrder(
        {
          productName: '  CNC Aluminum Housing  ',
          quantity: 250,
          dueDate: '2026-12-10',
        },
        refNow,
      );

      assert.deepEqual(result, {
        productName: 'CNC Aluminum Housing',
        quantity: 250,
        dueDate: '2026-12-10',
      });
    });

    it('rejects blank or overlong product names with 400 VALIDATION_ERROR', () => {
      for (const productName of ['', '   ', null, 'A'.repeat(256)]) {
        assert.throws(
          () => validateCreateOrder({ productName, quantity: 10, dueDate: '2026-12-20' }, refNow),
          (err) => {
            assert.ok(err instanceof AppError);
            assert.equal(err.status, 400);
            assert.equal(err.code, 'VALIDATION_ERROR');
            assert.ok(err.details.productName);
            return true;
          },
        );
      }
    });

    it('rejects non-integer, zero, negative, or out-of-range quantities', () => {
      for (const quantity of [0, -5, 2.5, '100', null, 2_147_483_648]) {
        assert.throws(
          () => validateCreateOrder({ productName: 'Widget', quantity, dueDate: '2026-12-20' }, refNow),
          (err) => {
            assert.equal(err.status, 400);
            assert.ok(err.details.quantity, `expected quantity error for ${JSON.stringify(quantity)}`);
            return true;
          },
        );
      }
    });

    it('rejects malformed, impossible, or past calendar dates', () => {
      for (const dueDate of ['12/20/2026', '2026-02-30', '2026-13-01', '2026-12-09', '', null]) {
        assert.throws(
          () => validateCreateOrder({ productName: 'Widget', quantity: 10, dueDate }, refNow),
          (err) => {
            assert.equal(err.status, 400);
            assert.ok(err.details.dueDate, `expected dueDate error for ${JSON.stringify(dueDate)}`);
            return true;
          },
        );
      }
    });

    it('aggregates multiple field errors in a single AppError', () => {
      assert.throws(
        () => validateCreateOrder({ productName: '', quantity: -1, dueDate: 'invalid' }, refNow),
        (err) => {
          assert.ok(err.details.productName);
          assert.ok(err.details.quantity);
          assert.ok(err.details.dueDate);
          return true;
        },
      );
    });
  });

  describe('validateOrderId', () => {
    it('parses valid positive integer IDs', () => {
      assert.equal(validateOrderId('1'), 1);
      assert.equal(validateOrderId('42'), 42);
      assert.equal(validateOrderId(7), 7);
    });

    it('rejects zero, negative, decimal, and non-numeric IDs', () => {
      for (const rawId of ['0', '-3', '1.5', 'abc', '']) {
        assert.throws(
          () => validateOrderId(rawId),
          (err) => err.status === 400 && Boolean(err.details.id),
        );
      }
    });
  });

  describe('validateUpdateStatus & validateUpdateOrder', () => {
    const refNow = new Date(2026, 11, 9); // Local Dec 9, 2026

    it('accepts all allowed order statuses', () => {
      for (const status of ['Pending', 'In Progress', 'Completed']) {
        assert.deepEqual(validateUpdateStatus({ status }), { status });
        assert.deepEqual(validateUpdateOrder({ status }, refNow), { status });
      }
    });

    it('accepts rescheduling dueDate to today or a future date', () => {
      assert.deepEqual(validateUpdateOrder({ dueDate: '2026-12-09' }, refNow), {
        dueDate: '2026-12-09',
      });
      assert.deepEqual(validateUpdateOrder({ dueDate: '2026-12-25' }, refNow), {
        dueDate: '2026-12-25',
      });
    });

    it('rejects rescheduling dueDate earlier than current date or empty body', () => {
      assert.throws(
        () => validateUpdateOrder({ dueDate: '2026-12-08' }, refNow),
        (err) => err.status === 400 && Boolean(err.details.dueDate),
      );
      assert.throws(
        () => validateUpdateOrder({}, refNow),
        (err) => err.status === 400 && err.code === 'VALIDATION_ERROR',
      );
    });
  });

  describe('validateListOrdersQuery', () => {
    it('returns default page=1, limit=20, and status=null when omitted', () => {
      assert.deepEqual(validateListOrdersQuery({}), { page: 1, limit: 20, status: null });
      assert.deepEqual(validateListOrdersQuery({ status: 'All' }), {
        page: 1,
        limit: 20,
        status: null,
      });
    });

    it('parses valid page, limit, and status filter values', () => {
      assert.deepEqual(
        validateListOrdersQuery({ page: '3', limit: '50', status: 'In Progress' }),
        { page: 3, limit: 50, status: 'In Progress' },
      );
    });

    it('rejects out-of-range pagination or unknown status filters', () => {
      for (const query of [
        { page: '0' },
        { page: '-1' },
        { page: 'abc' },
        { limit: '0' },
        { limit: '101' },
        { limit: 'xyz' },
        { status: 'Shipped' },
      ]) {
        assert.throws(
          () => validateListOrdersQuery(query),
          (err) => err.status === 400 && err.code === 'VALIDATION_ERROR',
        );
      }
    });
  });
});
