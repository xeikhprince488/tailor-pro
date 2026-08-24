import { Request, Response, NextFunction } from 'express';
import { categoryService } from '../services/category.service.js';

export async function getCategories(req: Request, res: Response, next: NextFunction) {
  try {
    const search = req.query.search as string | undefined;
    const sortBy = req.query.sortBy as string | undefined;
    const status = req.query.status as string | undefined;

    const categories = await categoryService.getAllCategories({ search, sortBy, status });
    return res.json({ success: true, data: categories });
  } catch (error) {
    next(error);
  }
}

export async function getCategoryById(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const category = await categoryService.getCategoryById(id);
    return res.json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
}

export async function createCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const category = await categoryService.createCategory(req.body);
    return res.status(201).json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
}

export async function updateCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const category = await categoryService.updateCategory(id, req.body);
    return res.json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
}

export async function deleteCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    await categoryService.softDeleteCategory(id);
    return res.json({ success: true, message: 'Category deleted successfully' });
  } catch (error) {
    next(error);
  }
}
