import { Request, Response, NextFunction } from 'express';
import { measurementService } from '../services/measurement.service.js';

export async function getMeasurements(req: Request, res: Response, next: NextFunction) {
  try {
    const categoryId = req.query.categoryId as string | undefined;
    const search = req.query.search as string | undefined;
    const sortBy = req.query.sortBy as string | undefined;

    const measurements = await measurementService.getAllMeasurements({ categoryId, search, sortBy });
    return res.json({ success: true, data: measurements });
  } catch (error) {
    next(error);
  }
}

export async function getMeasurementsByCategory(req: Request, res: Response, next: NextFunction) {
  try {
    const categoryId = (req.query.categoryId as string) || (req.params.id as string);
    const measurements = await measurementService.getMeasurementsByCategory(categoryId);
    return res.json({ success: true, data: measurements });
  } catch (error) {
    next(error);
  }
}

export async function getMeasurementById(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const measurement = await measurementService.getMeasurementById(id);
    return res.json({ success: true, data: measurement });
  } catch (error) {
    next(error);
  }
}

export async function createMeasurement(req: Request, res: Response, next: NextFunction) {
  try {
    const measurement = await measurementService.createMeasurement(req.body);
    return res.status(201).json({ success: true, data: measurement });
  } catch (error) {
    next(error);
  }
}

export async function updateMeasurement(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const measurement = await measurementService.updateMeasurement(id, req.body);
    return res.json({ success: true, data: measurement });
  } catch (error) {
    next(error);
  }
}

export async function deleteMeasurement(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    await measurementService.softDeleteMeasurement(id);
    return res.json({ success: true, message: 'Measurement deleted successfully' });
  } catch (error) {
    next(error);
  }
}
