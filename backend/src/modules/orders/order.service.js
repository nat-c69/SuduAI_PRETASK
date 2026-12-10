import { AppError } from '../../utils/AppError.js';
import { DEFAULT_ORDER_STATUS } from './order.constants.js';
import { computePriorityScore, toLocalIsoDate } from './priorityScorer.js';

/**
 * Business rules for production orders. Independent of HTTP and SQL details.
 * @param {ReturnType<import('./order.repository.js').createOrderRepository>} orderRepository
 * @param {{ now?: () => Date }} [options]
 */
export function createOrderService(orderRepository, { now = () => new Date() } = {}) {
  function attachPriority(order) {
    return {
      ...order,
      priority: computePriorityScore(order, now()),
    };
  }

  return {
    async listOrders({ page, limit, status = null }) {
      const offset = (page - 1) * limit;
      const { items, total } = await orderRepository.findAll({ limit, offset, status });
      const totalPages = Math.ceil(total / limit);

      return {
        data: items.map(attachPriority),
        meta: {
          page,
          limit,
          total,
          totalPages,
        },
      };
    },

    async createOrder({ productName, quantity, dueDate }) {
      const created = await orderRepository.create({
        productName,
        quantity,
        dueDate,
        status: DEFAULT_ORDER_STATUS,
      });
      return attachPriority(created);
    },

    /**
     * Updates order status and/or reschedules dueDate.
     * Rules:
     *  1. Completed is a terminal, read-only status: no status or due-date changes.
     *  2. Any non-completed order can be rescheduled (overdue or not).
     *  3. New dueDate cannot be earlier than current date.
     */
    async updateOrder(id, { status, dueDate }) {
      if (dueDate !== undefined && dueDate < toLocalIsoDate(now())) {
        throw AppError.validation('New due date cannot be earlier than today.', {
          dueDate: 'New due date cannot be earlier than today.',
        });
      }

      const existing = await orderRepository.findById(id);
      if (!existing) throw AppError.notFound(`Production order ${id} not found.`);
      if (existing.status === 'Completed') throw readOnlyError();

      // The repository only updates rows that are not Completed, so a concurrent
      // completion between findById and update is also rejected.
      const updated = await orderRepository.update(id, { status, dueDate });
      if (!updated) throw readOnlyError();
      return attachPriority(updated);
    },
  };
}

function readOnlyError() {
  return AppError.validation('Completed orders are read-only and cannot be modified.', {
    status: 'Completed orders are read-only and cannot be modified.',
  });
}
