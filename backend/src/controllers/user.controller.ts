import { Response, NextFunction } from 'express';
import { userService } from '../services/user.service.js';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';

export async function getAllUsers(_req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const users = await userService.getAllUsers();
    return res.status(200).json({
      success: true,
      data: users,
    });
  } catch (error) {
    next(error);
  }
}

export async function getUserById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const user = await userService.getUserById(String(req.params.id));
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    return res.status(200).json({
      success: true,
      data: user,
    });
  } catch (error) {
    next(error);
  }
}

export async function createUser(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const newUser = await userService.createUser(req.body);
    return res.status(201).json({
      success: true,
      data: newUser,
      message: 'User created successfully',
    });
  } catch (error) {
    next(error);
  }
}

export async function updateUser(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const updated = await userService.updateUser(String(req.params.id), req.body);
    return res.status(200).json({
      success: true,
      data: updated,
      message: 'User updated successfully',
    });
  } catch (error) {
    next(error);
  }
}

export async function changePassword(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const { newPassword } = req.body;
    const updated = await userService.changePassword(String(req.params.id), newPassword);
    return res.status(200).json({
      success: true,
      data: updated,
      message: 'Password changed successfully',
    });
  } catch (error) {
    next(error);
  }
}

export async function deactivateUser(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const updated = await userService.deactivateUser(String(req.params.id));
    return res.status(200).json({
      success: true,
      data: updated,
      message: 'User deactivated successfully',
    });
  } catch (error) {
    next(error);
  }
}

export async function activateUser(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const updated = await userService.activateUser(String(req.params.id));
    return res.status(200).json({
      success: true,
      data: updated,
      message: 'User activated successfully',
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteUser(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  try {
    const deleted = await userService.deleteUserPermanently(String(req.params.id));
    return res.status(200).json({
      success: true,
      data: deleted,
      message: 'User deleted permanently from system',
    });
  } catch (error) {
    next(error);
  }
}
