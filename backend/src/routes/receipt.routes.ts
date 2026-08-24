import { Router } from 'express';
import {
  generateCustomerReceipt,
  generateWorkerReceipt,
  getReceipt,
  getOrderReceipts,
} from '../controllers/receipt.controller.js';

const router = Router();

// Endpoint for single receipt by ID or Receipt Number
router.get('/receipts/:id', getReceipt);

// Endpoints under /orders/:orderId/receipts
router.post('/orders/:orderId/receipts/customer', generateCustomerReceipt);
router.post('/orders/:orderId/receipts/worker', generateWorkerReceipt);
router.get('/orders/:orderId/receipts', getOrderReceipts);

export default router;
