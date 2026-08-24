import { prisma } from '../config/prisma.js';
import { AppError, ErrorCode } from '../utils/errors.js';

export interface CreateCategoryPayload {
  name: string;
  description?: string;
  status?: 'Active' | 'Inactive';
}

export type UpdateCategoryPayload = Partial<CreateCategoryPayload>;

export interface CategoryQueryOptions {
  search?: string;
  sortBy?: string;
  status?: string;
}

export class CategoryService {
  async getAllCategories(options?: CategoryQueryOptions) {
    const where: { deletedAt: null; status?: string; OR?: Array<{ name?: { contains: string }; description?: { contains: string } }> } = {
      deletedAt: null,
    };

    if (options?.status && options.status !== 'All') {
      where.status = options.status;
    }

    if (options?.search) {
      const q = options.search.trim();
      where.OR = [
        { name: { contains: q } },
        { description: { contains: q } },
      ];
    }

    let orderBy: Record<string, 'asc' | 'desc'> = { name: 'asc' };
    if (options?.sortBy) {
      switch (options.sortBy) {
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
          orderBy = { name: 'asc' };
      }
    }

    return prisma.category.findMany({
      where,
      orderBy,
      include: {
        measurements: {
          where: { deletedAt: null },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });
  }

  async getCategoryById(id: string) {
    const category = await prisma.category.findFirst({
      where: { id, deletedAt: null },
      include: {
        measurements: {
          where: { deletedAt: null },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    if (!category) {
      throw new AppError('Category not found', ErrorCode.CATEGORY_NOT_FOUND, 404);
    }

    return category;
  }

  async createCategory(data: CreateCategoryPayload) {
    // Check for duplicate category name
    const existing = await prisma.category.findFirst({
      where: { name: data.name, deletedAt: null },
    });

    if (existing) {
      throw new AppError(`Category '${data.name}' already exists.`, ErrorCode.VALIDATION_ERROR, 409);
    }

    return prisma.category.create({
      data: {
        name: data.name,
        description: data.description,
        status: data.status || 'Active',
      },
      include: {
        measurements: {
          where: { deletedAt: null },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });
  }

  async updateCategory(id: string, data: UpdateCategoryPayload) {
    const category = await prisma.category.findFirst({
      where: { id, deletedAt: null },
    });

    if (!category) {
      throw new AppError('Category not found', ErrorCode.CATEGORY_NOT_FOUND, 404);
    }

    if (data.name && data.name !== category.name) {
      const duplicate = await prisma.category.findFirst({
        where: { name: data.name, deletedAt: null, NOT: { id } },
      });

      if (duplicate) {
        throw new AppError(`Category '${data.name}' already exists.`, ErrorCode.VALIDATION_ERROR, 409);
      }
    }

    return prisma.category.update({
      where: { id },
      data,
      include: {
        measurements: {
          where: { deletedAt: null },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });
  }

  async softDeleteCategory(id: string) {
    const category = await prisma.category.findFirst({
      where: { id, deletedAt: null },
    });

    if (!category) {
      throw new AppError('Category not found', ErrorCode.CATEGORY_NOT_FOUND, 404);
    }

    return prisma.category.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}

export const categoryService = new CategoryService();
