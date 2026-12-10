import {
  validateCreateOrder,
  validateListOrdersQuery,
  validateOrderId,
  validateUpdateOrder,
} from './order.validator.js';

export function createOrderController(orderService) {
  return {
    async list(req, res, next) {
      try {
        const query = validateListOrdersQuery(req.query);
        const result = await orderService.listOrders(query);
        res.json(result);
      } catch (err) {
        next(err);
      }
    },

    async create(req, res, next) {
      try {
        const input = validateCreateOrder(req.body);
        const order = await orderService.createOrder(input);
        res.status(201).json({ data: order });
      } catch (err) {
        next(err);
      }
    },

    async update(req, res, next) {
      try {
        const id = validateOrderId(req.params.id);
        const patch = validateUpdateOrder(req.body);
        const order = await orderService.updateOrder(id, patch);
        res.json({ data: order });
      } catch (err) {
        next(err);
      }
    },
  };
}
