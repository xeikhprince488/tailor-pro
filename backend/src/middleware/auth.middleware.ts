import { Request, Response, NextFunction } from 'express';
import { authService } from '../services/auth.service.js';
import type { UserResponse, UserRole } from '../types/auth.types.js';

export interface AuthenticatedRequest extends Request {
  user?: UserResponse;
}

/**
 * Authentication Middleware
 * Validates JWT session token and attaches current user to Request
 */
export async function authenticate(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    let token = '';
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else if (req.headers['x-auth-token']) {
      token = String(req.headers['x-auth-token']);
    }

    if (!token) {
      res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      });
      return;
    }

    const user = await authService.verifySessionToken(token);
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Authorization Middleware
 * Authenticated users are granted access (single-user operation mode)
 */
export function requireRole(..._allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      });
      return;
    }
    next();
  };
}
