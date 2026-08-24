import { Request, Response, NextFunction } from 'express';
import { paymentService } from '../services/payment.service.js';

export async function getPaymentsByOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const orderId = req.params.orderId as string;
    const payments = await paymentService.getPaymentsByOrder(orderId);
    return res.json({ success: true, data: payments });
  } catch (error) {
    next(error);
  }
}

export async function createPayment(req: Request, res: Response, next: NextFunction) {
  try {
    const { orderId, amount, paymentType, paymentDate, notes } = req.body as {
      orderId: string;
      amount: number;
      paymentType?: string;
      paymentDate?: string;
      notes?: string;
    };

    const payment = await paymentService.createPayment({
      orderId,
      amount,
      paymentType,
      paymentDate,
      notes,
    });
    return res.status(201).json({ success: true, data: payment });
  } catch (error) {
    next(error);
  }
}

export async function deletePayment(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const result = await paymentService.deletePayment(id);
    return res.json({ success: true, message: result.message });
  } catch (error) {
    next(error);
  }
}
