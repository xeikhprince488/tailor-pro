import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { AppError, ErrorCode } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

export interface AssignmentQueryOptions {
  search?: string;
  status?: string; // ACTIVE, HISTORICAL
  workerId?: string;
  orderId?: string;
  sortBy?: string;
  page?: number;
  limit?: number;
}

export interface AssignWorkerInput {
  orderId: string;
  workerId: string;
  allowReassign?: boolean;
}

export class AssignmentService {
  async getAssignments(options?: AssignmentQueryOptions) {
    const page = Math.max(1, options?.page || 1);
    const limit = Math.max(1, Math.min(100, options?.limit || 25));
    const skip = (page - 1) * limit;

    const where: Prisma.WorkerAssignmentWhereInput = {};

    if (options?.status && options.status !== 'All') {
      where.status = options.status;
    }

    if (options?.workerId && options.workerId !== 'All') {
      where.workerId = options.workerId;
    }

    if (options?.orderId && options.orderId !== 'All') {
      where.orderId = options.orderId;
    }

    if (options?.search) {
      const q = options.search.trim().toLowerCase();
      where.OR = [
        { order: { orderNumber: { contains: q } } },
        { order: { customerName: { contains: q } } },
        { worker: { name: { contains: q } } },
        { worker: { workerId: { contains: q } } },
      ];
    }

    let orderBy: Prisma.WorkerAssignmentOrderByWithRelationInput = { assignedAt: 'desc' };
    if (options?.sortBy) {
      switch (options.sortBy) {
        case 'oldest': orderBy = { assignedAt: 'asc' }; break;
        case 'ordNumAsc': orderBy = { order: { orderNumber: 'asc' } }; break;
        case 'ordNumDesc': orderBy = { order: { orderNumber: 'desc' } }; break;
        case 'workerNameAsc': orderBy = { worker: { name: 'asc' } }; break;
        case 'workerNameDesc': orderBy = { worker: { name: 'desc' } }; break;
        default: orderBy = { assignedAt: 'desc' }; break;
      }
    }

    const [total, assignments] = await Promise.all([
      prisma.workerAssignment.count({ where }),
      prisma.workerAssignment.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          worker: true,
          order: {
            include: {
              customer: true,
              category: true,
            },
          },
        },
      }),
    ]);

    return {
      assignments,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  async getAssignmentById(id: string) {
    const assignment = await prisma.workerAssignment.findUnique({
      where: { id },
      include: {
        worker: true,
        order: {
          include: {
            customer: true,
            category: true,
          },
        },
      },
    });

    if (!assignment) {
      throw new AppError('Assignment not found', ErrorCode.VALIDATION_ERROR, 404);
    }

    return assignment;
  }

  /**
   * Assigns or Reassigns a tailor worker to an order inside an atomic Prisma $transaction.
   * Preserves historical assignment records without deletion.
   */
  async assignWorker(inputOrOrderId: AssignWorkerInput | string, workerIdArg?: string, allowReassignArg?: boolean) {
    let orderId: string;
    let workerId: string;
    let allowReassign: boolean | undefined;

    if (typeof inputOrOrderId === 'object') {
      orderId = inputOrOrderId.orderId;
      workerId = inputOrOrderId.workerId;
      allowReassign = inputOrOrderId.allowReassign;
    } else {
      orderId = inputOrOrderId;
      workerId = workerIdArg!;
      allowReassign = allowReassignArg ?? true;
    }

    return prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({ where: { id: orderId, deletedAt: null } });
      if (!order) throw new AppError('Order not found', ErrorCode.ORDER_NOT_FOUND, 404);

      const worker = await tx.worker.findFirst({ where: { id: workerId, deletedAt: null } });
      if (!worker) throw new AppError('Worker not found', ErrorCode.WORKER_NOT_FOUND, 404);

      if (worker.status !== 'Active') {
        throw new AppError('Worker is inactive and cannot receive new assignments', ErrorCode.WORKER_INACTIVE, 400);
      }

      const activeAssignment = await tx.workerAssignment.findFirst({
        where: { orderId, status: 'ACTIVE' },
      });

      if (activeAssignment && !allowReassign && order.assignmentStatus === 'Assigned') {
        if (activeAssignment.workerId === workerId) {
          throw new AppError('Order is already assigned to this worker', ErrorCode.ORDER_ALREADY_ASSIGNED, 400);
        } else {
          throw new AppError('Order is already assigned to another active tailor', ErrorCode.ORDER_ALREADY_ASSIGNED, 400);
        }
      }

      const now = new Date();
      const nowStr = now.toISOString().split('T')[0];
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const isReassign = !!activeAssignment || order.assignmentStatus === 'Assigned';

      // 1. Set existing active assignment to HISTORICAL
      if (activeAssignment) {
        await tx.workerAssignment.updateMany({
          where: { orderId, status: 'ACTIVE' },
          data: { status: 'HISTORICAL', removedAt: now },
        });
      }

      // 2. Create new ACTIVE assignment
      const assignment = await tx.workerAssignment.create({
        data: {
          orderId,
          workerId,
          assignedAt: now,
          status: 'ACTIVE',
        },
        include: {
          worker: true,
          order: true,
        },
      });

      // 3. Update order assignmentStatus & log history
      await tx.order.update({
        where: { id: orderId },
        data: {
          assignmentStatus: 'Assigned',
          history: {
            create: [
              {
                event: isReassign ? 'WORKER_REASSIGNED' : 'WORKER_ASSIGNED',
                description: `Assigned to tailor ${worker.name} (${worker.workerId})`,
                timestamp: `${nowStr} — ${timeStr}`,
              },
            ],
          },
        },
      });

      logger.info(`Tailor ${worker.workerId} assigned to Order ${order.orderNumber}`);
      return assignment;
    }, { timeout: 15000 });
  }

  /**
   * Unassigns worker from an order inside an atomic transaction.
   */
  async unassignWorker(orderId: string) {
    return prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({ where: { id: orderId, deletedAt: null } });
      if (!order) throw new AppError('Order not found', ErrorCode.ORDER_NOT_FOUND, 404);

      const now = new Date();
      const nowStr = now.toISOString().split('T')[0];
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      // 1. Set existing active assignment to HISTORICAL
      await tx.workerAssignment.updateMany({
        where: { orderId, status: 'ACTIVE' },
        data: { status: 'HISTORICAL', removedAt: now },
      });

      // 2. Update order assignmentStatus to UNASSIGNED & log history
      const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: {
          assignmentStatus: 'Unassigned',
          history: {
            create: [
              {
                event: 'WORKER_UNASSIGNED',
                description: 'Worker assignment removed',
                timestamp: `${nowStr} — ${timeStr}`,
              },
            ],
          },
        },
      });

      logger.info(`Worker unassigned from Order ${order.orderNumber}`);
      return updatedOrder;
    }, { timeout: 15000 });
  }
}

export const assignmentService = new AssignmentService();
