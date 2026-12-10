import { Router } from 'express';
import { createOrderController } from './order.controller.js';

/**
 * Mounts the /api/orders endpoints.
 * @param {ReturnType<import('./order.service.js').createOrderService>} orderService
 */
export function createOrderRouter(orderService) {
  const controller = createOrderController(orderService);
  const router = Router();

  router.get('/', controller.list);
  router.post('/', controller.create);
  router.patch('/:id', controller.update);

  return router;
}
