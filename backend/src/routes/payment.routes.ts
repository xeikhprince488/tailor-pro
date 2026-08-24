import { Router } from 'express';
import { getPaymentsByOrder, createPayment, deletePayment } from '../controllers/payment.controller.js';
import { validate } from '../middleware/validate.js';
import { createPaymentSchema } from '../validators/payment.validator.js';

const router = Router();

router.get('/order/:orderId', getPaymentsByOrder);
router.get('/:orderId', getPaymentsByOrder);
router.post('/', validate(createPaymentSchema), createPayment);
router.delete('/:id', deletePayment);

export default router;
