import { Router } from 'express';
import { createOrderController } from './order.controller.js';

export function createOrderRouter(orderService) {
  const controller = createOrderController(orderService);
  const router = Router();

  router.get('/', controller.list);
  router.post('/', controller.create);
  router.patch('/:id', controller.update);

  return router;
}
