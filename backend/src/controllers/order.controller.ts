import { Request, Response, NextFunction } from 'express';
import { orderService } from '../services/order.service.js';

export async function getOrders(req: Request, res: Response, next: NextFunction) {
  try {
    const filters = {
      search: req.query.search as string | undefined,
      status: req.query.status as string | undefined,
      assignmentStatus: req.query.assignmentStatus as string | undefined,
      workerId: req.query.workerId as string | undefined,
      categoryId: req.query.categoryId as string | undefined,
      priority: req.query.priority as string | undefined,
      paymentStatus: req.query.paymentStatus as string | undefined,
      dateFilter: req.query.dateFilter as string | undefined,
      startDate: req.query.startDate as string | undefined,
      endDate: req.query.endDate as string | undefined,
      sortBy: req.query.sortBy as string | undefined,
      page: req.query.page ? parseInt(req.query.page as string, 10) : undefined,
      limit: req.query.limit ? parseInt(req.query.limit as string, 10) : undefined,
    };
    const result = await orderService.getAllOrders(filters);
    return res.json({
      success: true,
      data: result.orders,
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

export async function getOrderById(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const order = await orderService.getOrderById(id);
    return res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
}

export async function createOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const order = await orderService.createOrder(req.body);
    return res.status(201).json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
}

export async function updateOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const order = await orderService.updateOrder(id, req.body);
    return res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
}

export async function updateOrderStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    const { status, cancellationReason } = req.body as { status: 'Pending' | 'In Progress' | 'Ready' | 'Delivered' | 'Cancelled'; cancellationReason?: string };
    const order = await orderService.updateOrderStatus(id, status, cancellationReason);
    return res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
}

export async function deleteOrder(req: Request, res: Response, next: NextFunction) {
  try {
    const id = req.params.id as string;
    await orderService.softDeleteOrder(id);
    return res.json({ success: true, message: 'Order deleted successfully' });
  } catch (error) {
    next(error);
  }
}
