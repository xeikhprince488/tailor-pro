import { prisma } from '../config/prisma.js';
import { AppError, ErrorCode } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

export type PaymentStatusType = 'UNPAID' | 'PARTIALLY_PAID' | 'PAID';

export function calculatePaymentStatus(totalAmount: number, advancePaid: number, discount: number = 0): PaymentStatusType {
  const netTotal = Math.max(0, totalAmount - discount);
  if (advancePaid <= 0 || netTotal <= 0 && advancePaid <= 0) {
    return 'UNPAID';
  }
  if (advancePaid >= netTotal) {
    return 'PAID';
  }
  return 'PARTIALLY_PAID';
}

export class PaymentService {
  async getPaymentsByOrder(orderId: string) {
    const order = await prisma.order.findFirst({ where: { id: orderId, deletedAt: null } });
    if (!order) throw new AppError('Order not found', ErrorCode.ORDER_NOT_FOUND, 404);

    return prisma.payment.findMany({
      where: { orderId },
      orderBy: { createdAt: 'asc' },
    });
  }

  /**
   * Creates a payment record inside an atomic Prisma $transaction.
   * Validates amount, checks against remaining balance, and updates Order totals.
   */
  async createPayment(data: {
    orderId: string;
    amount: number;
    paymentType?: string;
    paymentDate?: string;
    notes?: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({ where: { id: data.orderId, deletedAt: null } });
      if (!order) throw new AppError('Order not found', ErrorCode.ORDER_NOT_FOUND, 404);

      if (typeof data.amount !== 'number' || isNaN(data.amount) || data.amount <= 0) {
        throw new AppError('Payment amount must be positive and greater than zero.', ErrorCode.INVALID_PAYMENT, 400);
      }

      // 1. Calculate existing payments total & net order total
      const existingAggregate = await tx.payment.aggregate({
        where: { orderId: data.orderId },
        _sum: { amount: true },
      });

      const currentPaid = existingAggregate._sum.amount || 0;
      const netTotal = Math.max(0, order.totalAmount - order.discount);
      const remainingBalance = Math.max(0, netTotal - currentPaid);

      if (data.amount > remainingBalance + 0.001) {
        throw new AppError(
          `Payment amount (Rs ${data.amount}) exceeds remaining balance (Rs ${remainingBalance}).`,
          ErrorCode.PAYMENT_EXCEEDS_TOTAL,
          400
        );
      }

      const paymentDate = data.paymentDate || new Date().toISOString().split('T')[0];
      const pType = data.paymentType || 'CASH';

      // 2. Create Payment record
      const payment = await tx.payment.create({
        data: {
          orderId: data.orderId,
          amount: data.amount,
          paymentType: pType,
          paymentDate,
          notes: data.notes || null,
        },
      });

      // 3. Recalculate new total paid and new remaining balance
      const newPaid = currentPaid + data.amount;
      const newRemaining = Math.max(0, netTotal - newPaid);

      const nowStr = new Date().toISOString().split('T')[0];
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      await tx.order.update({
        where: { id: data.orderId },
        data: {
          advancePaid: newPaid,
          remainingBalance: newRemaining,
          history: {
            create: [
              {
                event: 'PAYMENT_ADDED',
                description: `Payment of Rs ${data.amount.toLocaleString()} received via ${pType}`,
                timestamp: `${nowStr} — ${timeStr}`,
              },
            ],
          },
        },
      });

      logger.info(`Payment of Rs ${data.amount} recorded for Order ${order.orderNumber}`);
      return payment;
    }, { timeout: 15000 });
  }

  /**
   * Deletes a payment record inside an atomic Prisma $transaction.
   * Recalculates order balance and logs history.
   */
  async deletePayment(id: string) {
    return prisma.$transaction(async (tx) => {
      const payment = await tx.payment.findUnique({ where: { id } });
      if (!payment) throw new AppError('Payment record not found', ErrorCode.PAYMENT_NOT_FOUND, 404);

      const order = await tx.order.findFirst({ where: { id: payment.orderId, deletedAt: null } });
      if (!order) throw new AppError('Order not found', ErrorCode.ORDER_NOT_FOUND, 404);

      // Delete payment
      await tx.payment.delete({ where: { id } });

      // Aggregate remaining payments
      const remainingAggregate = await tx.payment.aggregate({
        where: { orderId: payment.orderId },
        _sum: { amount: true },
      });

      const newPaid = remainingAggregate._sum.amount || 0;
      const netTotal = Math.max(0, order.totalAmount - order.discount);
      const newRemaining = Math.max(0, netTotal - newPaid);

      const nowStr = new Date().toISOString().split('T')[0];
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      await tx.order.update({
        where: { id: payment.orderId },
        data: {
          advancePaid: newPaid,
          remainingBalance: newRemaining,
          history: {
            create: [
              {
                event: 'PAYMENT_DELETED',
                description: `Payment of Rs ${payment.amount.toLocaleString()} deleted`,
                timestamp: `${nowStr} — ${timeStr}`,
              },
            ],
          },
        },
      });

      logger.info(`Payment ${id} deleted for Order ${order.orderNumber}`);
      return { success: true, message: 'Payment record deleted successfully' };
    }, { timeout: 15000 });
  }
}

export const paymentService = new PaymentService();
