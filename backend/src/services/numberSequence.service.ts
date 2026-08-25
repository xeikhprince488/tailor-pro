import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';

export type SequenceType = 'CUSTOMER' | 'ORDER' | 'WORKER' | 'RECEIPT';

export class NumberSequenceService {
  /**
   * Generates next sequence number atomically inside a Prisma transaction.
   * Accepts an optional existing transaction client `tx` to avoid nested transaction timeouts.
   */
  async getNextSequence(type: SequenceType, customPrefix?: string, txClient?: Prisma.TransactionClient): Promise<{ formatted: string; seq: number }> {
    const execute = async (tx: Prisma.TransactionClient) => {
      const defaultPrefix = type === 'CUSTOMER' ? 'CUS' : type === 'ORDER' ? 'ORD' : type === 'WORKER' ? 'WRK' : 'RCT';
      const prefix = customPrefix || defaultPrefix;

      let seqRecord = await tx.numberSequence.findUnique({
        where: { type },
      });

      if (!seqRecord) {
        let initialVal = 0;
        if (type === 'CUSTOMER') {
          const maxCust = await tx.customer.findFirst({ orderBy: { customerSeq: 'desc' }, select: { customerSeq: true } });
          initialVal = maxCust?.customerSeq || 0;
        } else if (type === 'ORDER') {
          const maxOrd = await tx.order.findFirst({ orderBy: { orderSeq: 'desc' }, select: { orderSeq: true } });
          initialVal = maxOrd?.orderSeq || 0;
        } else if (type === 'WORKER') {
          const maxWrk = await tx.worker.findFirst({ orderBy: { workerNumber: 'desc' }, select: { workerNumber: true } });
          initialVal = maxWrk?.workerNumber || 0;
        } else if (type === 'RECEIPT') {
          const maxRct = await tx.receipt.findFirst({ orderBy: { receiptSeq: 'desc' }, select: { receiptSeq: true } });
          initialVal = maxRct?.receiptSeq || 0;
        }

        seqRecord = await tx.numberSequence.create({
          data: {
            type,
            prefix,
            currentValue: initialVal,
          },
        });
      } else if (seqRecord.prefix !== prefix) {
        await tx.numberSequence.update({
          where: { type },
          data: { prefix },
        });
      }

      const updatedSeq = await tx.numberSequence.update({
        where: { type },
        data: { currentValue: { increment: 1 } },
      });

      const nextVal = updatedSeq.currentValue;

      let formatted = '';
      if (type === 'ORDER') {
        const year = new Date().getFullYear();
        const numStr = String(nextVal).padStart(4, '0');
        formatted = `${prefix}-${year}-${numStr}`;
      } else if (type === 'RECEIPT') {
        const numStr = String(nextVal).padStart(6, '0');
        formatted = `${prefix}-${numStr}`;
      } else {
        const numStr = String(nextVal).padStart(4, '0');
        formatted = `${prefix}-${numStr}`;
      }

      return { formatted, seq: nextVal };
    };

    if (txClient) {
      return execute(txClient);
    } else {
      return prisma.$transaction(async (tx) => execute(tx), { timeout: 15000 });
    }
  }
}

export const numberSequenceService = new NumberSequenceService();
