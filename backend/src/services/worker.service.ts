import { prisma } from '../config/prisma.js';
import { getNextWorkerNumber } from '../utils/numberGenerator.js';
import { AppError, ErrorCode } from '../utils/errors.js';

export interface CreateWorkerPayload {
  name: string;
  phone: string;
  status?: 'Active' | 'Inactive';
  notes?: string | null;
}

export type UpdateWorkerPayload = Partial<CreateWorkerPayload>;

export interface WorkerQueryOptions {
  search?: string;
  status?: string;
  sortBy?: string;
  page?: number;
  limit?: number;
}

export class WorkerService {
  async getAllWorkers(options?: WorkerQueryOptions) {
    const page = Math.max(1, options?.page || 1);
    const limit = Math.max(1, Math.min(100, options?.limit || 25));
    const skip = (page - 1) * limit;

    const where: {
      deletedAt: null;
      status?: string;
      OR?: Array<
        | { workerId: { contains: string } }
        | { workerNumber: number }
        | { name: { contains: string } }
        | { phone: { contains: string } }
      >;
    } = {
      deletedAt: null,
    };

    if (options?.status && options.status !== 'All') {
      where.status = options.status;
    }

    if (options?.search) {
      const q = options.search.trim();
      const numMatch = q.replace(/\D/g, '');
      const parsedNum = numMatch ? parseInt(numMatch, 10) : NaN;

      const searchOr: Array<
        | { workerId: { contains: string } }
        | { workerNumber: number }
        | { name: { contains: string } }
        | { phone: { contains: string } }
      > = [
        { workerId: { contains: q } },
        { name: { contains: q } },
        { phone: { contains: q } },
      ];

      if (!isNaN(parsedNum) && parsedNum > 0) {
        searchOr.push({ workerNumber: parsedNum });
      }

      where.OR = searchOr;
    }

    let orderBy: Record<string, 'asc' | 'desc'> = { workerNumber: 'asc' };
    if (options?.sortBy) {
      switch (options.sortBy) {
        case 'workerIdAsc':
        case 'numAsc':
          orderBy = { workerNumber: 'asc' };
          break;
        case 'workerIdDesc':
        case 'numDesc':
          orderBy = { workerNumber: 'desc' };
          break;
        case 'nameAsc':
          orderBy = { name: 'asc' };
          break;
        case 'nameDesc':
          orderBy = { name: 'desc' };
          break;
        case 'latest':
          orderBy = { createdAt: 'desc' };
          break;
        case 'oldest':
          orderBy = { createdAt: 'asc' };
          break;
        default:
          orderBy = { workerNumber: 'asc' };
      }
    }

    const [total, workers] = await Promise.all([
      prisma.worker.count({ where }),
      prisma.worker.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          _count: {
            select: { assignments: true },
          },
          assignments: {
            where: { status: 'ACTIVE' },
            include: {
              order: {
                select: {
                  id: true,
                  orderNumber: true,
                  customerName: true,
                  categoryName: true,
                  status: true,
                  deliveryDate: true,
                },
              },
            },
          },
        },
      }),
    ]);

    return {
      workers,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async getWorkerById(id: string) {
    const worker = await prisma.worker.findFirst({
      where: { id, deletedAt: null },
      include: {
        _count: {
          select: { assignments: true },
        },
        assignments: {
          orderBy: { assignedAt: 'desc' },
          include: {
            order: true,
          },
        },
      },
    });

    if (!worker) {
      throw new AppError('Worker not found', ErrorCode.WORKER_NOT_FOUND, 404);
    }

    return worker;
  }

  async createWorker(data: CreateWorkerPayload) {
    if (!data.name || !data.name.trim()) {
      throw new AppError('Worker name is required', ErrorCode.VALIDATION_ERROR, 400);
    }
    if (!data.phone || !data.phone.trim()) {
      throw new AppError('Worker phone is required', ErrorCode.VALIDATION_ERROR, 400);
    }

    return prisma.$transaction(
      async (tx) => {
        const { formatted, seq } = await getNextWorkerNumber('WRK', tx);

        return tx.worker.create({
          data: {
            name: data.name.trim(),
            phone: data.phone.trim(),
            status: data.status || 'Active',
            notes: data.notes || null,
            workerId: formatted,
            workerNumber: seq,
          },
          include: {
            _count: {
              select: { assignments: true },
            },
          },
        });
      },
      { timeout: 15000 }
    );
  }

  async updateWorker(id: string, data: UpdateWorkerPayload) {
    const worker = await prisma.worker.findFirst({
      where: { id, deletedAt: null },
    });

    if (!worker) {
      throw new AppError('Worker not found', ErrorCode.WORKER_NOT_FOUND, 404);
    }

    return prisma.worker.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name.trim() }),
        ...(data.phone !== undefined && { phone: data.phone.trim() }),
        ...(data.status !== undefined && { status: data.status }),
        ...(data.notes !== undefined && { notes: data.notes }),
      },
      include: {
        _count: {
          select: { assignments: true },
        },
      },
    });
  }

  async softDeleteWorker(id: string) {
    const worker = await prisma.worker.findFirst({
      where: { id, deletedAt: null },
    });

    if (!worker) {
      throw new AppError('Worker not found', ErrorCode.WORKER_NOT_FOUND, 404);
    }

    await prisma.workerAssignment.updateMany({
      where: { workerId: id, status: 'ACTIVE' },
      data: { status: 'HISTORICAL', removedAt: new Date() },
    });

    return prisma.worker.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}

export const workerService = new WorkerService();
