import { prisma } from '../config/prisma.js';
import { assetService } from './asset.service.js';
import { AppError, ErrorCode } from '../utils/errors.js';

export type MeasurementValueType = 'NUMBER' | 'TEXT' | 'OPTION';

export interface CreateMeasurementPayload {
  categoryId: string;
  name: string;
  valueType?: MeasurementValueType;
  unit?: string;
  required?: boolean;
  imagePath?: string | null;
  imageBase64?: string | null;
  sortOrder?: number;
  options?: string | null;
}

export type UpdateMeasurementPayload = Partial<Omit<CreateMeasurementPayload, 'categoryId'>>;

export interface MeasurementQueryOptions {
  categoryId?: string;
  search?: string;
  sortBy?: string;
}

export class MeasurementService {
  async getAllMeasurements(options?: MeasurementQueryOptions) {
    const where: {
      deletedAt: null;
      categoryId?: string;
      OR?: Array<{ name?: { contains: string }; unit?: { contains: string } }>;
    } = {
      deletedAt: null,
    };

    if (options?.categoryId && options.categoryId !== 'All') {
      where.categoryId = options.categoryId;
    }

    if (options?.search) {
      const q = options.search.trim();
      where.OR = [
        { name: { contains: q } },
        { unit: { contains: q } },
      ];
    }

    let orderBy: Record<string, 'asc' | 'desc'> = { sortOrder: 'asc' };
    if (options?.sortBy) {
      switch (options.sortBy) {
        case 'nameAsc':
          orderBy = { name: 'asc' };
          break;
        case 'nameDesc':
          orderBy = { name: 'desc' };
          break;
        case 'sortAsc':
          orderBy = { sortOrder: 'asc' };
          break;
        case 'sortDesc':
          orderBy = { sortOrder: 'desc' };
          break;
        case 'latest':
          orderBy = { createdAt: 'desc' };
          break;
        case 'oldest':
          orderBy = { createdAt: 'asc' };
          break;
        default:
          orderBy = { sortOrder: 'asc' };
      }
    }

    return prisma.measurement.findMany({
      where,
      orderBy,
      include: {
        category: {
          select: { id: true, name: true },
        },
      },
    });
  }

  async getMeasurementsByCategory(categoryId: string) {
    const category = await prisma.category.findFirst({
      where: { id: categoryId, deletedAt: null },
    });

    if (!category) {
      throw new AppError('Category not found', ErrorCode.CATEGORY_NOT_FOUND, 404);
    }

    return prisma.measurement.findMany({
      where: { categoryId, deletedAt: null },
      orderBy: { sortOrder: 'asc' },
    });
  }

  async getMeasurementById(id: string) {
    const measurement = await prisma.measurement.findFirst({
      where: { id, deletedAt: null },
      include: {
        category: { select: { id: true, name: true } },
      },
    });

    if (!measurement) {
      throw new AppError('Measurement definition not found', ErrorCode.INVALID_MEASUREMENT, 404);
    }

    return measurement;
  }

  async createMeasurement(data: CreateMeasurementPayload) {
    // 1. Validate category existence
    const category = await prisma.category.findFirst({
      where: { id: data.categoryId, deletedAt: null },
    });

    if (!category) {
      throw new AppError('Category not found', ErrorCode.CATEGORY_NOT_FOUND, 404);
    }

    // 2. Handle reference image upload if base64 data provided
    let finalImagePath: string | null = data.imagePath || null;
    if (data.imageBase64) {
      finalImagePath = await assetService.saveBase64Asset(
        'measurements',
        data.imageBase64,
        `measurement_${Date.now()}`
      );
    }

    // 3. Determine sort order if not provided
    let sortOrder = data.sortOrder;
    if (sortOrder === undefined) {
      const highest = await prisma.measurement.findFirst({
        where: { categoryId: data.categoryId, deletedAt: null },
        orderBy: { sortOrder: 'desc' },
        select: { sortOrder: true },
      });
      sortOrder = (highest?.sortOrder || 0) + 1;
    }

    return prisma.measurement.create({
      data: {
        categoryId: data.categoryId,
        name: data.name,
        valueType: data.valueType || 'NUMBER',
        unit: data.unit || 'inches',
        required: data.required !== undefined ? data.required : true,
        imagePath: finalImagePath,
        sortOrder,
        options: data.options || null,
      },
    });
  }

  async updateMeasurement(id: string, data: UpdateMeasurementPayload) {
    const existing = await prisma.measurement.findFirst({
      where: { id, deletedAt: null },
    });

    if (!existing) {
      throw new AppError('Measurement definition not found', ErrorCode.INVALID_MEASUREMENT, 404);
    }

    const { imageBase64, ...cleanData } = data;
    let finalImagePath = existing.imagePath;

    // Image Replacement: save new asset first, then update DB, then delete old file
    if (imageBase64) {
      const newPath = await assetService.saveBase64Asset(
        'measurements',
        imageBase64,
        `measurement_${Date.now()}`
      );
      const oldPath = existing.imagePath;
      finalImagePath = newPath;

      const updated = await prisma.measurement.update({
        where: { id },
        data: {
          ...cleanData,
          imagePath: finalImagePath,
        },
      });

      if (oldPath && oldPath !== newPath) {
        await assetService.deleteAsset(oldPath);
      }

      return updated;
    }

    // Image Deletion check
    if (data.imagePath === null && existing.imagePath) {
      const oldPath = existing.imagePath;

      const updated = await prisma.measurement.update({
        where: { id },
        data: {
          ...cleanData,
          imagePath: null,
        },
      });

      await assetService.deleteAsset(oldPath);
      return updated;
    }

    return prisma.measurement.update({
      where: { id },
      data: {
        ...cleanData,
        imagePath: finalImagePath,
      },
    });
  }

  async softDeleteMeasurement(id: string) {
    const existing = await prisma.measurement.findFirst({
      where: { id, deletedAt: null },
    });

    if (!existing) {
      throw new AppError('Measurement definition not found', ErrorCode.INVALID_MEASUREMENT, 404);
    }

    return prisma.measurement.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}

export const measurementService = new MeasurementService();
