import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service.js';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';

export async function getSetupStatus(_req: Request, res: Response, next: NextFunction) {
  try {
    const status = await authService.getSetupStatus();
    return res.status(200).json({
      success: true,
      data: status,
    });
  } catch (error) {
    next(error);
  }
}

export async function createInitialAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const session = await authService.createInitialAdmin(req.body);
    return res.status(201).json({
      success: true,
      data: session,
      message: 'Initial administrator account created successfully',
    });
  } catch (error) {
    next(error);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { username, password } = req.body;
    const session = await authService.login(username, password);
    return res.status(200).json({
      success: true,
      data: session,
      message: 'Login successful',
    });
  } catch (error) {
    next(error);
  }
}

export async function getCurrentUser(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    return res.status(200).json({
      success: true,
      data: req.user,
    });
  } catch (error) {
    next(error);
  }
}

export async function logout(_req: Request, res: Response) {
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
}
