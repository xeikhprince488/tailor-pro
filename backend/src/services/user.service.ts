import bcrypt from 'bcryptjs';
import { prisma } from '../config/prisma.js';
import { AppError, ErrorCode } from '../utils/errors.js';
import { logger } from '../utils/logger.js';
import type { UserResponse, UserRole } from '../types/auth.types.js';

import { sanitizeUser } from './auth.service.js';

export class UserService {
  async getAllUsers(): Promise<UserResponse[]> {
    const users = await prisma.user.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'asc' },
    });
    return users.map(sanitizeUser);
  }

  async getUserById(id: string): Promise<UserResponse | null> {
    const user = await prisma.user.findFirst({
      where: { id, deletedAt: null },
    });
    return user ? sanitizeUser(user) : null;
  }

  async createUser(data: {
    name: string;
    username: string;
    password: string;
    role?: UserRole;
    isActive?: boolean;
  }): Promise<UserResponse> {
    if (!data.name || data.name.trim().length === 0) {
      throw new AppError('Name is required', ErrorCode.VALIDATION_ERROR, 400);
    }

    const cleanUsername = data.username ? data.username.trim().toLowerCase() : '';
    if (!cleanUsername || cleanUsername.length < 3) {
      throw new AppError('Username must be at least 3 characters long', ErrorCode.VALIDATION_ERROR, 400);
    }

    if (!data.password || data.password.length < 8) {
      throw new AppError('Password must be at least 8 characters long', ErrorCode.VALIDATION_ERROR, 400);
    }

    const existing = await prisma.user.findFirst({
      where: { username: cleanUsername, deletedAt: null },
    });
    if (existing) {
      throw new AppError('Username is already in use', ErrorCode.VALIDATION_ERROR, 400);
    }

    const role: UserRole = data.role === 'ADMIN' ? 'ADMIN' : 'STAFF';
    const isActive = data.isActive !== undefined ? Boolean(data.isActive) : true;
    const passwordHash = await bcrypt.hash(data.password, 10);

    const newUser = await prisma.user.create({
      data: {
        name: data.name.trim(),
        username: cleanUsername,
        passwordHash,
        role,
        isActive,
      },
    });

    logger.info(`User created: ${newUser.username} (${newUser.role})`);
    return sanitizeUser(newUser);
  }

  private async checkLastActiveAdminProtection(targetUserId: string, newRole?: UserRole, newIsActive?: boolean): Promise<void> {
    const targetUser = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!targetUser || targetUser.role !== 'ADMIN') return;

    const willBeInactive = newIsActive === false;
    const willBeDemoted = newRole && newRole !== 'ADMIN';

    if (willBeInactive || willBeDemoted) {
      const activeAdminCount = await prisma.user.count({
        where: {
          role: 'ADMIN',
          isActive: true,
          deletedAt: null,
        },
      });

      if (activeAdminCount <= 1) {
        throw new AppError('Cannot deactivate or demote the last active Administrator', ErrorCode.VALIDATION_ERROR, 400);
      }
    }
  }

  async updateUser(
    id: string,
    data: {
      name?: string;
      username?: string;
      role?: UserRole;
      isActive?: boolean;
    }
  ): Promise<UserResponse> {
    const user = await prisma.user.findFirst({ where: { id, deletedAt: null } });
    if (!user) {
      throw new AppError('User not found', ErrorCode.NOT_FOUND, 404);
    }

    await this.checkLastActiveAdminProtection(id, data.role, data.isActive);

    const updateData: {
      name?: string;
      username?: string;
      role?: string;
      isActive?: boolean;
    } = {};

    if (data.name !== undefined) {
      if (data.name.trim().length === 0) throw new AppError('Name cannot be empty', ErrorCode.VALIDATION_ERROR, 400);
      updateData.name = data.name.trim();
    }

    if (data.username !== undefined) {
      const cleanUsername = data.username.trim().toLowerCase();
      if (cleanUsername.length < 3) throw new AppError('Username must be at least 3 characters', ErrorCode.VALIDATION_ERROR, 400);

      const existing = await prisma.user.findFirst({
        where: { username: cleanUsername, NOT: { id }, deletedAt: null },
      });
      if (existing) throw new AppError('Username is already taken', ErrorCode.VALIDATION_ERROR, 400);
      updateData.username = cleanUsername;
    }

    if (data.role !== undefined) {
      if (!['ADMIN', 'STAFF'].includes(data.role)) throw new AppError('Invalid user role', ErrorCode.VALIDATION_ERROR, 400);
      updateData.role = data.role;
    }

    if (data.isActive !== undefined) {
      updateData.isActive = Boolean(data.isActive);
    }

    const updated = await prisma.user.update({
      where: { id },
      data: updateData,
    });

    logger.info(`Updated user profile: ${updated.username}`);
    return sanitizeUser(updated);
  }

  async changePassword(id: string, newPassword: string): Promise<UserResponse> {
    const user = await prisma.user.findFirst({ where: { id, deletedAt: null } });
    if (!user) {
      throw new AppError('User not found', ErrorCode.NOT_FOUND, 404);
    }

    if (!newPassword || newPassword.length < 8) {
      throw new AppError('New password must be at least 8 characters long', ErrorCode.VALIDATION_ERROR, 400);
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    const updated = await prisma.user.update({
      where: { id },
      data: { passwordHash },
    });

    logger.info(`Password updated for user: ${updated.username}`);
    return sanitizeUser(updated);
  }

  async deactivateUser(id: string): Promise<UserResponse> {
    return this.updateUser(id, { isActive: false });
  }

  async activateUser(id: string): Promise<UserResponse> {
    return this.updateUser(id, { isActive: true });
  }

  async deleteUserPermanently(id: string): Promise<UserResponse> {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new AppError('User not found', ErrorCode.NOT_FOUND, 404);
    }

    await this.checkLastActiveAdminProtection(id, undefined, false);

    const deleted = await prisma.user.delete({
      where: { id },
    });

    logger.info(`Permanently deleted user: ${deleted.username}`);
    return sanitizeUser(deleted);
  }
}

export const userService = new UserService();
