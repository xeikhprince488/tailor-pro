import { prisma } from '../config/prisma.js';
import { numberSequenceService } from './numberSequence.service.js';
import { AppError, ErrorCode } from '../utils/errors.js';
import { calculatePaymentStatus } from './payment.service.js';

export interface ReceiptSnapshot {
  receiptType: 'CUSTOMER' | 'WORKER';
  orderId: string;
  orderNumber: string;
  customerNumber: number;
  customerName: string;
  customerPhone?: string;
  categoryName: string;
  workerId?: string;
  workerName?: string;
  workerAssignmentId?: string;
  assignedAt?: string | Date;
  bookingDate: string;
  deliveryDate: string;
  priority: string;
  status: string;
  measurements: Array<{
    name: string;
    value: string;
    unit?: string;
  }>;
  paymentSummary?: {
    totalAmount: number;
    advancePaid: number;
    discount: number;
    netTotal: number;
    remainingBalance: number;
    paymentStatus: string;
  };
  paymentStatus?: string;
  designNotes?: string | null;
  specialInstructions?: string | null;
  notes?: string | null;
  shopInfo: {
    name: string;
    address: string;
    phone: string;
    city: string;
    logoUrl?: string | null;
  };
  generatedAt: string;
}

export interface ParsedReceipt {
  id: string;
  receiptNumber: string;
  receiptSeq: number;
  orderId: string;
  receiptType: 'CUSTOMER' | 'WORKER';
  workerAssignmentId: string | null;
  snapshot: ReceiptSnapshot;
  generatedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export class ReceiptService {
  /**
   * Helper to load shop settings snapshot
   */
  private async getShopInfoSnapshot() {
    const settings = await prisma.settings.findMany();
    const settingsMap = new Map(settings.map((s) => [s.key, s.value]));

    return {
      name: settingsMap.get('shopName') || 'TAILOR PRO',
      address: settingsMap.get('shopAddress') || '',
      phone: settingsMap.get('shopPhone') || '',
      city: settingsMap.get('city') || 'Lahore',
      logoUrl: settingsMap.get('logoUrl') || null,
    };
  }

  /**
   * Generate Customer Receipt immediately after Order creation.
   * Does NOT require Worker Assignment.
   * Duplicate Protection & Concurrency Double-Click Protection included.
   */
  async generateCustomerReceipt(orderId: string): Promise<ParsedReceipt> {
    const order = await prisma.order.findFirst({
      where: { id: orderId, deletedAt: null },
      include: {
        customer: true,
        category: true,
        measurements: true,
        payments: true,
      },
    });

    if (!order) {
      throw new AppError('Order not found or has been deleted', ErrorCode.ORDER_NOT_FOUND, 404);
    }

    if (!order.customer || order.customer.deletedAt) {
      throw new AppError('Associated customer record not found', ErrorCode.CUSTOMER_NOT_FOUND, 404);
    }

    // Duplicate Protection: Check if a CUSTOMER receipt already exists for this order
    const existingReceipt = await prisma.receipt.findFirst({
      where: { orderId: order.id, receiptType: 'CUSTOMER' },
      orderBy: { createdAt: 'desc' },
    });

    if (existingReceipt) {
      return {
        ...existingReceipt,
        receiptType: 'CUSTOMER',
        snapshot: JSON.parse(existingReceipt.snapshotData) as ReceiptSnapshot,
      };
    }

    // Load shop info
    const shopInfo = await this.getShopInfoSnapshot();

    // Compute payment details
    const netTotal = Math.max(0, order.totalAmount - order.discount);
    const remainingBalance = Math.max(0, netTotal - order.advancePaid);
    const paymentStatus = calculatePaymentStatus(order.totalAmount, order.advancePaid, order.discount);

    // Build snapshot payload
    const snapshot: ReceiptSnapshot = {
      receiptType: 'CUSTOMER',
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerNumber: order.customerNumber,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      categoryName: order.categoryName,
      bookingDate: order.bookingDate,
      deliveryDate: order.deliveryDate,
      priority: order.priority,
      status: order.status,
      measurements: order.measurements.map((m) => ({
        name: m.measurementName,
        value: m.value,
        unit: m.unit || 'inches',
      })),
      paymentSummary: {
        totalAmount: order.totalAmount,
        advancePaid: order.advancePaid,
        discount: order.discount,
        netTotal,
        remainingBalance,
        paymentStatus,
      },
      designNotes: order.designNotes || null,
      specialInstructions: order.specialInstructions || null,
      notes: order.notes || null,
      shopInfo,
      generatedAt: new Date().toISOString(),
    };

    // Execute atomic transaction for Sequence + Receipt Creation
    return prisma.$transaction(async (tx) => {
      // Secondary concurrency check inside transaction
      const doubleCheck = await tx.receipt.findFirst({
        where: { orderId: order.id, receiptType: 'CUSTOMER' },
      });
      if (doubleCheck) {
        return {
          ...doubleCheck,
          receiptType: 'CUSTOMER' as const,
          snapshot: JSON.parse(doubleCheck.snapshotData) as ReceiptSnapshot,
        };
      }

      const { formatted, seq } = await numberSequenceService.getNextSequence('RECEIPT', 'RCT', tx);

      const receipt = await tx.receipt.create({
        data: {
          receiptNumber: formatted,
          receiptSeq: seq,
          orderId: order.id,
          receiptType: 'CUSTOMER',
          snapshotData: JSON.stringify(snapshot),
        },
      });

      // Log Order History
      await tx.orderHistory.create({
        data: {
          orderId: order.id,
          event: 'Customer Receipt Generated',
          description: `Customer Receipt ${formatted} generated`,
          timestamp: new Date().toISOString(),
        },
      });

      return {
        ...receipt,
        receiptType: 'CUSTOMER' as const,
        snapshot,
      };
    }, { timeout: 15000 });
  }

  /**
   * Generate Worker / Stitcher Receipt.
   * REQUIRES Order to be assigned to a Worker.
   * Fails with ORDER_NOT_ASSIGNED if unassigned.
   */
  async generateWorkerReceipt(orderId: string): Promise<ParsedReceipt> {
    const order = await prisma.order.findFirst({
      where: { id: orderId, deletedAt: null },
      include: {
        measurements: true,
        assignments: {
          where: { status: 'ACTIVE', removedAt: null },
          include: { worker: true },
          orderBy: { assignedAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!order) {
      throw new AppError('Order not found or has been deleted', ErrorCode.ORDER_NOT_FOUND, 404);
    }

    // Check Assignment
    const activeAssignment = order.assignments[0];
    if (order.assignmentStatus !== 'Assigned' || !activeAssignment || !activeAssignment.worker || activeAssignment.worker.deletedAt) {
      throw new AppError(
        'Worker receipt requires order to be assigned to an active worker',
        ErrorCode.ORDER_NOT_ASSIGNED,
        400
      );
    }

    const worker = activeAssignment.worker;

    // Duplicate Protection: Check if a WORKER receipt already exists for this active assignment
    const existingReceipt = await prisma.receipt.findFirst({
      where: {
        orderId: order.id,
        receiptType: 'WORKER',
        workerAssignmentId: activeAssignment.id,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (existingReceipt) {
      return {
        ...existingReceipt,
        receiptType: 'WORKER',
        snapshot: JSON.parse(existingReceipt.snapshotData) as ReceiptSnapshot,
      };
    }

    // Load shop info
    const shopInfo = await this.getShopInfoSnapshot();
    const paymentStatus = calculatePaymentStatus(order.totalAmount, order.advancePaid, order.discount);

    // Build snapshot payload for worker (no full financial history)
    const snapshot: ReceiptSnapshot = {
      receiptType: 'WORKER',
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerNumber: order.customerNumber,
      customerName: order.customerName,
      categoryName: order.categoryName,
      workerId: worker.workerId,
      workerName: worker.name,
      workerAssignmentId: activeAssignment.id,
      assignedAt: activeAssignment.assignedAt.toISOString(),
      bookingDate: order.bookingDate,
      deliveryDate: order.deliveryDate,
      priority: order.priority,
      status: order.status,
      measurements: order.measurements.map((m) => ({
        name: m.measurementName,
        value: m.value,
        unit: m.unit || 'inches',
      })),
      designNotes: order.designNotes || null,
      specialInstructions: order.specialInstructions || null,
      notes: order.notes || null,
      paymentStatus,
      shopInfo,
      generatedAt: new Date().toISOString(),
    };

    // Execute atomic transaction
    return prisma.$transaction(async (tx) => {
      // Concurrency check inside transaction
      const doubleCheck = await tx.receipt.findFirst({
        where: {
          orderId: order.id,
          receiptType: 'WORKER',
          workerAssignmentId: activeAssignment.id,
        },
      });
      if (doubleCheck) {
        return {
          ...doubleCheck,
          receiptType: 'WORKER' as const,
          snapshot: JSON.parse(doubleCheck.snapshotData) as ReceiptSnapshot,
        };
      }

      const { formatted, seq } = await numberSequenceService.getNextSequence('RECEIPT', 'RCT', tx);

      const receipt = await tx.receipt.create({
        data: {
          receiptNumber: formatted,
          receiptSeq: seq,
          orderId: order.id,
          receiptType: 'WORKER',
          workerAssignmentId: activeAssignment.id,
          snapshotData: JSON.stringify(snapshot),
        },
      });

      // Log Order History
      await tx.orderHistory.create({
        data: {
          orderId: order.id,
          event: 'Worker Receipt Generated',
          description: `Worker Receipt ${formatted} generated for ${worker.name} (${worker.workerId})`,
          timestamp: new Date().toISOString(),
        },
      });

      return {
        ...receipt,
        receiptType: 'WORKER' as const,
        snapshot,
      };
    }, { timeout: 15000 });
  }

  /**
   * Retrieve a specific receipt by ID or Receipt Number
   */
  async getReceipt(receiptId: string): Promise<ParsedReceipt> {
    const receipt = await prisma.receipt.findFirst({
      where: {
        OR: [{ id: receiptId }, { receiptNumber: receiptId }],
      },
    });

    if (!receipt) {
      throw new AppError('Receipt not found', ErrorCode.RESOURCE_NOT_FOUND, 404);
    }

    return {
      ...receipt,
      receiptType: receipt.receiptType as 'CUSTOMER' | 'WORKER',
      snapshot: JSON.parse(receipt.snapshotData) as ReceiptSnapshot,
    };
  }

  /**
   * List all generated receipts for an Order
   */
  async getOrderReceipts(orderId: string): Promise<ParsedReceipt[]> {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true },
    });

    if (!order) {
      throw new AppError('Order not found', ErrorCode.ORDER_NOT_FOUND, 404);
    }

    const receipts = await prisma.receipt.findMany({
      where: { orderId },
      orderBy: { createdAt: 'desc' },
    });

    return receipts.map((r) => ({
      ...r,
      receiptType: r.receiptType as 'CUSTOMER' | 'WORKER',
      snapshot: JSON.parse(r.snapshotData) as ReceiptSnapshot,
    }));
  }
}

export const receiptService = new ReceiptService();
