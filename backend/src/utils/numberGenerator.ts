import { Prisma } from '@prisma/client';
import { numberSequenceService } from '../services/numberSequence.service.js';

export async function getNextCustomerNumber(prefix = 'CUS', tx?: Prisma.TransactionClient): Promise<{ formatted: string; seq: number }> {
  return numberSequenceService.getNextSequence('CUSTOMER', prefix, tx);
}

export async function getNextOrderNumber(prefix = 'ORD', tx?: Prisma.TransactionClient): Promise<{ formatted: string; seq: number }> {
  return numberSequenceService.getNextSequence('ORDER', prefix, tx);
}

export async function getNextWorkerNumber(prefix = 'WRK', tx?: Prisma.TransactionClient): Promise<{ formatted: string; seq: number }> {
  return numberSequenceService.getNextSequence('WORKER', prefix, tx);
}
