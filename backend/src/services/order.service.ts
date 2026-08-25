import { Prisma } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { getNextOrderNumber } from '../utils/numberGenerator.js';
import { AppError, ErrorCode } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

const ALLOWED_STATUS_TRANSITIONS: Record<string, string[]> = {
  'Pending': ['In Progress', 'Cancelled'],
  'In Progress': ['Ready', 'Cancelled'],
  'Ready': ['Delivered', 'Cancelled'],
  'Delivered': [],
  'Cancelled': [],
};

export interface OrderFilterParams {
  search?: string;
  status?: string;
  assignmentStatus?: string;
  workerId?: string;
  categoryId?: string;
  priority?: string;
  paymentStatus?: string;
  dateFilter?: string;
  startDate?: string;
  endDate?: string;
  sortBy?: string;
  page?: number;
  limit?: number;
}

export interface CreateOrderInput {
  customerId: string;
  categoryId: string;
  bookingDate: string;
  deliveryDate: string;
  priority?: 'Normal' | 'Urgent' | 'Express';
  status?: 'Pending' | 'In Progress' | 'Ready' | 'Delivered' | 'Cancelled';
  assignmentStatus?: 'Unassigned' | 'Assigned';
  totalAmount: number;
  advancePaid?: number;
  advanceAmount?: number;
  discount?: number;
  discountAmount?: number;
  measurements: Record<string, string | number | boolean>;
  notes?: string;
  fabricColor?: string;
  fabricType?: string;
  collarStyle?: string;
  pocketStyle?: string;
  designNotes?: string;
  specialInstructions?: string;
  otherInstructions?: string;
  orderReferenceImage?: string;
}

export interface UpdateOrderInput {
  customerId?: string;
  categoryId?: string;
  bookingDate?: string;
  deliveryDate?: string;
  priority?: 'Normal' | 'Urgent' | 'Express';
  status?: 'Pending' | 'In Progress' | 'Ready' | 'Delivered' | 'Cancelled';
  assignmentStatus?: 'Unassigned' | 'Assigned';
  totalAmount?: number;
  advancePaid?: number;
  discount?: number;
  measurements?: Record<string, string | number | boolean>;
  notes?: string;
  fabricColor?: string;
  fabricType?: string;
  collarStyle?: string;
  pocketStyle?: string;
  designNotes?: string;
  specialInstructions?: string;
  otherInstructions?: string;
  orderReferenceImage?: string;
  cancellationReason?: string;
}

export class OrderService {
  validateStatusTransition(_currentStatus: string, _nextStatus: string): void {
    // Flexible status transitions allowed: Any status can transition to any other status
    return;
  }

  async validateOrderMeasurements(
    categoryId: string,
    measurements: Record<string, string | number | boolean>,
    tx: Prisma.TransactionClient
  ): Promise<{ measurementId?: string; measurementName: string; value: string; unit?: string }[]> {
    const category = await tx.category.findFirst({
      where: { id: categoryId, deletedAt: null },
      include: {
        measurements: {
          where: { deletedAt: null },
        },
      },
    });

    if (!category) {
      throw new AppError('Category not found', ErrorCode.CATEGORY_NOT_FOUND, 404);
    }

    const categoryMeasurements = category.measurements;
    const snapshots: { measurementId?: string; measurementName: string; value: string; unit?: string }[] = [];

    for (const catM of categoryMeasurements) {
      const val = measurements[catM.name] !== undefined ? measurements[catM.name] : measurements[catM.id];

      if (catM.required) {
        if (val === undefined || val === null || String(val).trim() === '') {
          throw new AppError(
            `Required measurement missing: ${catM.name}`,
            ErrorCode.REQUIRED_MEASUREMENT_MISSING,
            400
          );
        }
      }

      if (val !== undefined && val !== null && String(val).trim() !== '') {
        const valStr = String(val).trim();

        if (catM.valueType === 'NUMBER') {
          const numVal = Number(valStr);
          if (isNaN(numVal)) {
            throw new AppError(
              `Invalid numeric value for measurement: ${catM.name}`,
              ErrorCode.INVALID_MEASUREMENT,
              400
            );
          }
        }

        if (catM.valueType === 'OPTION' && catM.options) {
          try {
            let optionsList: string[] = [];
            if (catM.options.startsWith('[')) {
              const parsed = JSON.parse(catM.options) as unknown;
              if (Array.isArray(parsed)) {
                optionsList = parsed.map((item: unknown) =>
                  typeof item === 'object' && item !== null && 'label' in item ? String((item as { label: string }).label) : String(item)
                );
              }
            } else {
              optionsList = catM.options.split(',').map((s) => s.trim());
            }

            if (optionsList.length > 0 && !optionsList.includes(valStr)) {
              throw new AppError(
                `Invalid option selected for measurement: ${catM.name}. Expected one of: ${optionsList.join(', ')}`,
                ErrorCode.INVALID_MEASUREMENT,
                400
              );
            }
          } catch (e: unknown) {
            // Ignore parse errors if options string is plain
          }
        }

        snapshots.push({
          measurementId: catM.id,
          measurementName: catM.name,
          value: valStr,
          unit: catM.unit || 'inches',
        });
      }
    }

    // Include custom submitted measurements not defined in category if any
    for (const [mKey, mVal] of Object.entries(measurements)) {
      if (mVal !== undefined && mVal !== null && String(mVal).trim() !== '') {
        const alreadyIncluded = snapshots.some((s) => s.measurementName === mKey || s.measurementId === mKey);
        if (!alreadyIncluded) {
          snapshots.push({
            measurementName: mKey,
            value: String(mVal).trim(),
            unit: 'inches',
          });
        }
      }
    }

    return snapshots;
  }

  async getAllOrders(filters?: OrderFilterParams) {
    const page = Math.max(1, filters?.page || 1);
    const limit = Math.max(1, Math.min(100, filters?.limit || 25));
    const skip = (page - 1) * limit;

    const where: Prisma.OrderWhereInput = { deletedAt: null };

    if (filters?.status && filters.status !== 'All') {
      where.status = filters.status;
    }

    if (filters?.assignmentStatus && filters.assignmentStatus !== 'All') {
      where.assignmentStatus = filters.assignmentStatus;
    }

    if (filters?.categoryId && filters.categoryId !== 'All') {
      where.categoryId = filters.categoryId;
    }

    if (filters?.priority && filters.priority !== 'All') {
      where.priority = filters.priority;
    }

    if (filters?.paymentStatus && filters.paymentStatus !== 'All') {
      const pStat = filters.paymentStatus.toUpperCase().replace(/\s+/g, '_');
      if (pStat === 'UNPAID') {
        where.advancePaid = { lte: 0 };
      } else if (pStat === 'PAID') {
        where.remainingBalance = { lte: 0 };
        where.advancePaid = { gt: 0 };
      } else if (pStat === 'PARTIALLY_PAID' || pStat === 'PARTIAL') {
        where.advancePaid = { gt: 0 };
        where.remainingBalance = { gt: 0 };
      }
    }

    if (filters?.workerId && filters.workerId !== 'All') {
      where.assignments = {
        some: {
          workerId: filters.workerId,
          status: 'ACTIVE',
        },
      };
    }

    if (filters?.search) {
      const q = filters.search.trim().toLowerCase();
      const numQuery = parseInt(q.replace(/\D/g, ''), 10);

      where.OR = [
        { orderNumber: { contains: q } },
        { customerName: { contains: q } },
        { customerPhone: { contains: q } },
        { categoryName: { contains: q } },
        ...(!isNaN(numQuery) ? [{ customerNumber: numQuery }] : []),
      ];
    }

    let orderBy: Prisma.OrderOrderByWithRelationInput = { createdAt: 'desc' };

    switch (filters?.sortBy) {
      case 'deliveryNearest': orderBy = { deliveryDate: 'asc' }; break;
      case 'deliveryLatest': orderBy = { deliveryDate: 'desc' }; break;
      case 'bookingLatest': orderBy = { bookingDate: 'desc' }; break;
      case 'bookingOldest': orderBy = { bookingDate: 'asc' }; break;
      case 'ordNumAsc': orderBy = { orderNumber: 'asc' }; break;
      case 'ordNumDesc': orderBy = { orderNumber: 'desc' }; break;
      case 'custNameAsc': orderBy = { customerName: 'asc' }; break;
      case 'custNameDesc': orderBy = { customerName: 'desc' }; break;
      case 'categoryAsc': orderBy = { categoryName: 'asc' }; break;
      case 'statusAsc': orderBy = { status: 'asc' }; break;
      case 'amountHigh':
      case 'totalAmountDesc': orderBy = { totalAmount: 'desc' }; break;
      case 'amountLow':
      case 'totalAmountAsc': orderBy = { totalAmount: 'asc' }; break;
      case 'paidHigh':
      case 'paidAmountDesc': orderBy = { advancePaid: 'desc' }; break;
      case 'paidLow':
      case 'paidAmountAsc': orderBy = { advancePaid: 'asc' }; break;
      case 'balanceHigh':
      case 'remainingHigh': orderBy = { remainingBalance: 'desc' }; break;
      case 'balanceLow':
      case 'remainingLow': orderBy = { remainingBalance: 'asc' }; break;
      default: orderBy = { createdAt: 'desc' }; break;
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          customer: true,
          category: true,
          measurements: true,
          assignments: {
            where: { status: 'ACTIVE' },
            include: { worker: true },
          },
          payments: { orderBy: { createdAt: 'asc' } },
          history: { orderBy: { createdAt: 'asc' } },
        },
      }),
      prisma.order.count({ where }),
    ]);

    return {
      orders,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  async getOrderById(id: string) {
    const order = await prisma.order.findFirst({
      where: { id, deletedAt: null },
      include: {
        customer: true,
        category: true,
        measurements: true,
        assignments: {
          orderBy: { createdAt: 'desc' },
          include: { worker: true },
        },
        payments: { orderBy: { createdAt: 'asc' } },
        history: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (!order) {
      throw new AppError('Order not found', ErrorCode.ORDER_NOT_FOUND, 404);
    }

    return order;
  }

  async createOrder(data: CreateOrderInput) {
    return prisma.$transaction(async (tx) => {
      const customer = await tx.customer.findFirst({ where: { id: data.customerId, deletedAt: null } });
      if (!customer) throw new AppError('Customer not found', ErrorCode.CUSTOMER_NOT_FOUND, 404);

      const category = await tx.category.findFirst({ where: { id: data.categoryId, deletedAt: null } });
      if (!category) throw new AppError('Category not found', ErrorCode.CATEGORY_NOT_FOUND, 404);

      const measurementSnapshots = await this.validateOrderMeasurements(data.categoryId, data.measurements, tx);

      const { formatted, seq } = await getNextOrderNumber('ORD', tx);
      const advance = data.advancePaid || 0;
      const disc = data.discount || 0;
      const netTotal = Math.max(0, data.totalAmount - disc);

      if (advance > netTotal + 0.001 && data.totalAmount > 0) {
        throw new AppError('Initial payment cannot exceed total order amount.', ErrorCode.PAYMENT_EXCEEDS_TOTAL, 400);
      }

      const remaining = Math.max(0, data.totalAmount - advance - disc);
      const nowStr = new Date().toISOString().split('T')[0];
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      const initialStatus = data.status || 'Pending';
      const initialAssignment = 'Unassigned';

      const order = await tx.order.create({
        data: {
          orderNumber: formatted,
          orderSeq: seq,
          customerId: customer.id,
          customerNumber: customer.customerSeq,
          customerName: customer.name,
          customerPhone: customer.phone,
          categoryId: category.id,
          categoryName: category.name,
          bookingDate: data.bookingDate,
          deliveryDate: data.deliveryDate,
          priority: data.priority || 'Normal',
          status: initialStatus,
          assignmentStatus: initialAssignment,
          totalAmount: data.totalAmount,
          advancePaid: advance,
          discount: disc,
          remainingBalance: remaining,
          notes: data.notes,
          fabricColor: data.fabricColor,
          fabricType: data.fabricType,
          collarStyle: data.collarStyle,
          pocketStyle: data.pocketStyle,
          designNotes: data.designNotes,
          specialInstructions: data.specialInstructions,
          otherInstructions: data.otherInstructions,
          orderReferenceImage: data.orderReferenceImage,

          measurements: {
            create: measurementSnapshots.map((s) => ({
              measurementId: s.measurementId,
              measurementName: s.measurementName,
              value: s.value,
              unit: s.unit || 'inches',
            })),
          },

          history: {
            create: [
              {
                event: 'ORDER_CREATED',
                description: `Order created for ${customer.name} (${formatted})`,
                timestamp: `${nowStr} — ${timeStr}`,
              },
            ],
          },

          payments: advance > 0 ? {
            create: [
              {
                amount: advance,
                paymentType: 'ADVANCE',
                paymentDate: data.bookingDate,
                notes: 'Advance payment received on order booking',
              },
            ],
          } : undefined,
        },
        include: {
          customer: true,
          category: true,
          measurements: true,
          payments: true,
          history: true,
        },
      });

      logger.info(`Atomic order created successfully: ${order.orderNumber}`);
      return order;
    }, { timeout: 15000 });
  }

  async updateOrder(id: string, data: UpdateOrderInput) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.order.findFirst({ where: { id, deletedAt: null } });
      if (!existing) throw new AppError('Order not found', ErrorCode.ORDER_NOT_FOUND, 404);

      if (data.status && data.status !== existing.status) {
        this.validateStatusTransition(existing.status, data.status);
      }

      let newCustomerId = existing.customerId;
      let newCustomerName = existing.customerName;
      let newCustomerPhone = existing.customerPhone;
      let newCustomerSeq = existing.customerNumber;

      if (data.customerId && data.customerId !== existing.customerId) {
        const customer = await tx.customer.findFirst({ where: { id: data.customerId, deletedAt: null } });
        if (!customer) throw new AppError('Customer not found', ErrorCode.CUSTOMER_NOT_FOUND, 404);
        newCustomerId = customer.id;
        newCustomerName = customer.name;
        newCustomerPhone = customer.phone;
        newCustomerSeq = customer.customerSeq;
      }

      let newCategoryId = existing.categoryId;
      let newCategoryName = existing.categoryName;
      if (data.categoryId && data.categoryId !== existing.categoryId) {
        const category = await tx.category.findFirst({ where: { id: data.categoryId, deletedAt: null } });
        if (!category) throw new AppError('Category not found', ErrorCode.CATEGORY_NOT_FOUND, 404);
        newCategoryId = category.id;
        newCategoryName = category.name;
      }

      const nowStr = new Date().toISOString().split('T')[0];
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      const historyToCreate: { event: string; description: string; timestamp: string }[] = [];
      if (data.status && data.status !== existing.status) {
        historyToCreate.push({
          event: 'ORDER_STATUS_CHANGED',
          description: `Status updated from ${existing.status} to ${data.status}`,
          timestamp: `${nowStr} — ${timeStr}`,
        });
      }

      if (data.cancellationReason) {
        historyToCreate.push({
          event: 'ORDER_CANCELLED',
          description: `Reason: ${data.cancellationReason}`,
          timestamp: `${nowStr} — ${timeStr}`,
        });
      }

      const newTotal = data.totalAmount !== undefined ? data.totalAmount : existing.totalAmount;
      const newAdvance = data.advancePaid !== undefined ? data.advancePaid : existing.advancePaid;
      const newDiscount = data.discount !== undefined ? data.discount : existing.discount;
      const remainingBalance = Math.max(0, newTotal - newAdvance - newDiscount);

      // Handle measurements update if provided
      if (data.measurements) {
        const measurementSnapshots = await this.validateOrderMeasurements(newCategoryId, data.measurements, tx);
        await tx.orderMeasurement.deleteMany({ where: { orderId: id } });
        await tx.orderMeasurement.createMany({
          data: measurementSnapshots.map((s) => ({
            orderId: id,
            measurementId: s.measurementId,
            measurementName: s.measurementName,
            value: s.value,
            unit: s.unit || 'inches',
          })),
        });
      }

      const updated = await tx.order.update({
        where: { id },
        data: {
          customerId: newCustomerId,
          customerName: newCustomerName,
          customerPhone: newCustomerPhone,
          customerNumber: newCustomerSeq,
          categoryId: newCategoryId,
          categoryName: newCategoryName,
          bookingDate: data.bookingDate !== undefined ? data.bookingDate : existing.bookingDate,
          deliveryDate: data.deliveryDate !== undefined ? data.deliveryDate : existing.deliveryDate,
          priority: data.priority !== undefined ? data.priority : existing.priority,
          status: data.status !== undefined ? data.status : existing.status,
          totalAmount: newTotal,
          advancePaid: newAdvance,
          discount: newDiscount,
          remainingBalance,
          notes: data.notes !== undefined ? data.notes : existing.notes,
          fabricColor: data.fabricColor !== undefined ? data.fabricColor : existing.fabricColor,
          fabricType: data.fabricType !== undefined ? data.fabricType : existing.fabricType,
          collarStyle: data.collarStyle !== undefined ? data.collarStyle : existing.collarStyle,
          pocketStyle: data.pocketStyle !== undefined ? data.pocketStyle : existing.pocketStyle,
          designNotes: data.designNotes !== undefined ? data.designNotes : existing.designNotes,
          specialInstructions: data.specialInstructions !== undefined ? data.specialInstructions : existing.specialInstructions,
          otherInstructions: data.otherInstructions !== undefined ? data.otherInstructions : existing.otherInstructions,
          orderReferenceImage: data.orderReferenceImage !== undefined ? data.orderReferenceImage : existing.orderReferenceImage,
          cancellationReason: data.cancellationReason !== undefined ? data.cancellationReason : existing.cancellationReason,
          history: historyToCreate.length > 0 ? { create: historyToCreate } : undefined,
        },
        include: {
          customer: true,
          category: true,
          measurements: true,
          assignments: { include: { worker: true } },
          payments: true,
          history: true,
        },
      });

      return updated;
    }, { timeout: 15000 });
  }

  async updateOrderStatus(id: string, status: 'Pending' | 'In Progress' | 'Ready' | 'Delivered' | 'Cancelled', cancellationReason?: string) {
    return this.updateOrder(id, { status, cancellationReason });
  }

  async softDeleteOrder(id: string) {
    const existing = await prisma.order.findFirst({ where: { id, deletedAt: null } });
    if (!existing) throw new AppError('Order not found', ErrorCode.ORDER_NOT_FOUND, 404);

    return prisma.order.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}

export const orderService = new OrderService();
