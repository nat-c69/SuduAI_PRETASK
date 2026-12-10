import { AppError } from '../../utils/AppError.js';
import { DEFAULT_ORDER_STATUS } from './order.constants.js';
import { computePriorityScore, toLocalIsoDate } from './priorityScorer.js';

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

    async updateOrder(id, { status, dueDate }) {
      if (dueDate !== undefined && dueDate < toLocalIsoDate(now())) {
        throw AppError.validation('Due date cannot be earlier than today.', {
          dueDate: 'Due date cannot be earlier than today.',
        });
      }

      const existing = await orderRepository.findById(id);
      if (!existing) throw AppError.notFound(`Production order ${id} not found.`);
      if (existing.status === 'Completed') throw readOnlyError();

      const updated = await orderRepository.update(id, { status, dueDate });
      if (!updated) throw readOnlyError();
      return attachPriority(updated);
    },
  };
}

function readOnlyError() {
  return AppError.validation('Completed orders cannot be modified.', {
    status: 'Completed orders cannot be modified.',
  });
}
