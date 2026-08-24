import { Request, Response, NextFunction } from 'express';
import { workerService } from '../services/worker.service.js';

export async function getWorkers(req: Request, res: Response, next: NextFunction) {
  try {
    const search = req.query.search as string | undefined;
    const status = req.query.status as string | undefined;
    const sortBy = req.query.sortBy as string | undefined;
    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 25;

    const result = await workerService.getAllWorkers({ search, status, sortBy, page, limit });
    return res.json({
      success: true,
      data: result.workers,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
}

export async function getWorkerById(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const worker = await workerService.getWorkerById(id);
    return res.json({ success: true, data: worker });
  } catch (error) {
    next(error);
  }
}

export async function createWorker(req: Request, res: Response, next: NextFunction) {
  try {
    const worker = await workerService.createWorker(req.body);
    return res.status(201).json({ success: true, data: worker });
  } catch (error) {
    next(error);
  }
}

export async function updateWorker(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const worker = await workerService.updateWorker(id, req.body);
    return res.json({ success: true, data: worker });
  } catch (error) {
    next(error);
  }
}

export async function deleteWorker(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    await workerService.softDeleteWorker(id);
    return res.json({ success: true, message: 'Worker deleted successfully' });
  } catch (error) {
    next(error);
  }
}
