import { numberSequenceService } from '../services/numberSequence.service.js';

export async function getNextCustomerNumber(prefix = 'CUS', tx?: any): Promise<{ formatted: string; seq: number }> {
  return numberSequenceService.getNextSequence('CUSTOMER', prefix, tx);
}

export async function getNextOrderNumber(prefix = 'ORD', tx?: any): Promise<{ formatted: string; seq: number }> {
  return numberSequenceService.getNextSequence('ORDER', prefix, tx);
}

export async function getNextWorkerNumber(prefix = 'WRK', tx?: any): Promise<{ formatted: string; seq: number }> {
  return numberSequenceService.getNextSequence('WORKER', prefix, tx);
}
