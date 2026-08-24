import { prisma } from '../config/prisma.js';
import { getNextCustomerNumber } from '../utils/numberGenerator.js';

export interface CustomerQueryOptions {
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export class CustomerService {
  async getAllCustomers(options?: CustomerQueryOptions) {
    const where: any = { deletedAt: null };

    if (options?.search) {
      const q = options.search.trim();
      const numClean = q.replace(/^CUS-/i, '').replace(/^#/, '').trim();
      const isNum = !isNaN(Number(numClean)) && numClean !== '';

      const searchConditions: any[] = [
        { customerNumber: { contains: q } },
        { name: { contains: q } },
        { phone: { contains: q } },
        { alternativePhone: { contains: q } },
        { city: { contains: q } },
      ];

      if (isNum) {
        searchConditions.push({ customerSeq: Number(numClean) });
      }

      where.OR = searchConditions;
    }

    // Determine sorting
    let orderBy: any = { customerSeq: 'asc' };
    if (options?.sortBy) {
      switch (options.sortBy) {
        case 'numAsc':
          orderBy = { customerSeq: 'asc' };
          break;
        case 'numDesc':
          orderBy = { customerSeq: 'desc' };
          break;
        case 'nameAsc':
          orderBy = { name: 'asc' };
          break;
        case 'nameDesc':
          orderBy = { name: 'desc' };
          break;
        case 'phoneAsc':
          orderBy = { phone: 'asc' };
          break;
        case 'phoneDesc':
          orderBy = { phone: 'desc' };
          break;
        case 'latest':
          orderBy = { createdAt: 'desc' };
          break;
        case 'oldest':
          orderBy = { createdAt: 'asc' };
          break;
        default:
          orderBy = { customerSeq: 'asc' };
      }
    }

    const page = options?.page ? Math.max(1, options.page) : undefined;
    const limit = options?.limit ? Math.max(1, options.limit) : undefined;

    const total = await prisma.customer.count({ where });

    const customers = await prisma.customer.findMany({
      where,
      orderBy,
      skip: page && limit ? (page - 1) * limit : undefined,
      take: limit,
      include: {
        _count: {
          select: { orders: { where: { deletedAt: null } } },
        },
        orders: {
          where: { deletedAt: null },
          select: {
            id: true,
            totalAmount: true,
            advancePaid: true,
            discount: true,
            bookingDate: true,
            deliveryDate: true,
            status: true,
          },
          orderBy: { bookingDate: 'desc' },
          take: 1,
        },
      },
    });

    return {
      customers,
      pagination: {
        total,
        page: page || 1,
        limit: limit || total,
        totalPages: limit ? Math.max(1, Math.ceil(total / limit)) : 1,
      },
    };
  }

  async getCustomerById(id: string) {
    return prisma.customer.findFirst({
      where: { id, deletedAt: null },
      include: {
        _count: {
          select: { orders: { where: { deletedAt: null } } },
        },
        orders: {
          where: { deletedAt: null },
          orderBy: { bookingDate: 'desc' },
        },
      },
    });
  }

  async createCustomer(data: {
    name: string;
    phone: string;
    alternativePhone?: string;
    email?: string;
    address: string;
    city?: string;
    reference?: string;
    notes?: string;
  }) {
    return prisma.$transaction(async (tx) => {
      const { formatted, seq } = await getNextCustomerNumber('CUS', tx);

      return tx.customer.create({
        data: {
          ...data,
          customerNumber: formatted,
          customerSeq: seq,
        },
      });
    }, { timeout: 15000 });
  }

  async updateCustomer(id: string, data: any) {
    // Prevent modifying system controlled fields
    const { id: _, customerNumber, customerSeq, createdAt, updatedAt, deletedAt, ...allowedData } = data;

    return prisma.customer.update({
      where: { id },
      data: allowedData,
    });
  }

  async softDeleteCustomer(id: string) {
    return prisma.customer.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}

export const customerService = new CustomerService();
