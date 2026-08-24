import { Request, Response, NextFunction } from 'express';
import { assignmentService } from '../services/assignment.service.js';

export async function getAssignments(req: Request, res: Response, next: NextFunction) {
  try {
    const filters = {
      search: req.query.search as string | undefined,
      status: req.query.status as string | undefined,
      workerId: req.query.workerId as string | undefined,
      orderId: req.query.orderId as string | undefined,
      sortBy: req.query.sortBy as string | undefined,
      page: req.query.page ? parseInt(req.query.page as string, 10) : undefined,
      limit: req.query.limit ? parseInt(req.query.limit as string, 10) : undefined,
    };

    const result = await assignmentService.getAssignments(filters);
    return res.json({
      success: true,
      data: result.assignments,
      pagination: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getAssignmentById(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const assignment = await assignmentService.getAssignmentById(id);
    return res.json({ success: true, data: assignment });
  } catch (error) {
    next(error);
  }
}

export async function assignWorker(req: Request, res: Response, next: NextFunction) {
  try {
    const { orderId, workerId, allowReassign } = req.body as { orderId: string; workerId: string; allowReassign?: boolean };
    const assignment = await assignmentService.assignWorker({ orderId, workerId, allowReassign });
    return res.status(201).json({ success: true, data: assignment });
  } catch (error) {
    next(error);
  }
}

export async function reassignWorker(req: Request, res: Response, next: NextFunction) {
  try {
    const { orderId, workerId } = req.body as { orderId: string; workerId: string };
    const assignment = await assignmentService.assignWorker({ orderId, workerId, allowReassign: true });
    return res.status(200).json({ success: true, data: assignment });
  } catch (error) {
    next(error);
  }
}

export async function unassignWorker(req: Request, res: Response, next: NextFunction) {
  try {
    const orderId = req.params.orderId as string;
    await assignmentService.unassignWorker(orderId);
    return res.json({ success: true, message: 'Worker unassigned successfully' });
  } catch (error) {
    next(error);
  }
}
