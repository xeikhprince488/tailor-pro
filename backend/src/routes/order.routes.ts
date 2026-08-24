import { Router } from 'express';
import {
  getOrders,
  getOrderById,
  createOrder,
  updateOrder,
  updateOrderStatus,
  deleteOrder,
} from '../controllers/order.controller.js';
import { validate } from '../middleware/validate.js';
import { createOrderSchema, updateOrderSchema, updateOrderStatusSchema } from '../validators/order.validator.js';

const router = Router();

router.get('/', getOrders);
router.get('/:id', getOrderById);
router.post('/', validate(createOrderSchema), createOrder);
router.put('/:id', validate(updateOrderSchema), updateOrder);
router.patch('/:id/status', validate(updateOrderStatusSchema), updateOrderStatus);
router.delete('/:id', deleteOrder);

export default router;
