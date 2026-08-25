import { Prisma } from '@prisma/client';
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
    const where: Prisma.CustomerWhereInput = { deletedAt: null };

    if (options?.search) {
      const q = options.search.trim();
      const numClean = q.replace(/^CUS-/i, '').replace(/^#/, '').trim();
      const isNum = !isNaN(Number(numClean)) && numClean !== '';

      const searchConditions: Prisma.CustomerWhereInput[] = [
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
    let orderBy: Prisma.CustomerOrderByWithRelationInput = { customerSeq: 'asc' };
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
        case 'dateAsc':
          orderBy = { createdAt: 'asc' };
          break;
        case 'dateDesc':
          orderBy = { createdAt: 'desc' };
          break;
      }
    }

    const page = options?.page && options.page > 0 ? options.page : 1;
    const limit = options?.limit && options.limit > 0 ? options.limit : 50;
    const skip = (page - 1) * limit;

    const [total, customers] = await Promise.all([
      prisma.customer.count({ where }),
      prisma.customer.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          orders: {
            where: { deletedAt: null },
            orderBy: { createdAt: 'desc' },
            take: 1,
            select: {
              id: true,
              totalAmount: true,
              advancePaid: true,
              discount: true,
              bookingDate: true,
              deliveryDate: true,
              status: true,
            },
          },
          _count: {
            select: { orders: { where: { deletedAt: null } } },
          },
        },
      }),
    ]);

    return {
      customers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    };
  }

  async getCustomerById(id: string) {
    return prisma.customer.findFirst({
      where: { id, deletedAt: null },
      include: {
        orders: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'desc' },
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

  async updateCustomer(id: string, data: Prisma.CustomerUpdateInput) {
    // Prevent modifying system controlled fields
    const { id: _, customerNumber, customerSeq, createdAt, updatedAt, deletedAt, ...allowedData } = data as Record<string, unknown>;

    return prisma.customer.update({
      where: { id },
      data: allowedData as Prisma.CustomerUpdateInput,
    });
  }

  async softDeleteCustomer(id: string) {
    const now = new Date();
    return prisma.customer.update({
      where: { id },
      data: {
        deletedAt: now,
      },
    });
  }
}

export const customerService = new CustomerService();
