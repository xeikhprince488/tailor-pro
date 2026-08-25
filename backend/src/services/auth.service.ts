import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/prisma.js';
import { AppError, ErrorCode } from '../utils/errors.js';
import { logger } from '../utils/logger.js';
import type { UserResponse, AuthSession, SetupStatusResponse, UserRole } from '../types/auth.types.js';

const JWT_SECRET = process.env.JWT_SECRET || 'tailor-system-offline-jwt-secret-key-2026';
const JWT_EXPIRES_IN = '7d';

// Simple in-memory rate limiting map for login attempts
const failedAttemptsMap = new Map<string, { count: number; lastAttempt: number }>();

export function sanitizeUser(user: {
  id: string;
  name: string;
  username: string;
  role?: string | null;
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): UserResponse {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    role: (user.role || 'ADMIN') as UserRole,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt ? user.lastLoginAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

export class AuthService {
  async getSetupStatus(): Promise<SetupStatusResponse> {
    const count = await prisma.user.count({
      where: { deletedAt: null },
    });
    return { hasUsers: count > 0 };
  }

  async createInitialAdmin(data: {
    name: string;
    username: string;
    password: string;
  }): Promise<AuthSession> {
    const { hasUsers } = await this.getSetupStatus();
    if (hasUsers) {
      throw new AppError('Initial setup has already been completed.', ErrorCode.VALIDATION_ERROR, 400);
    }

    if (!data.name || data.name.trim().length === 0) {
      throw new AppError('Name is required', ErrorCode.VALIDATION_ERROR, 400);
    }

    const cleanUsername = data.username ? data.username.trim().toLowerCase() : '';
    if (!cleanUsername || cleanUsername.length < 3) {
      throw new AppError('Username must be at least 3 characters', ErrorCode.VALIDATION_ERROR, 400);
    }

    if (!data.password || data.password.length < 8) {
      throw new AppError('Password must be at least 8 characters long', ErrorCode.VALIDATION_ERROR, 400);
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    const newAdmin = await prisma.user.create({
      data: {
        name: data.name.trim(),
        username: cleanUsername,
        passwordHash,
        role: 'ADMIN',
        isActive: true,
        lastLoginAt: new Date(),
      },
    });

    logger.info(`Initial ADMIN user created: ${newAdmin.username}`);

    const sanitized = sanitizeUser(newAdmin);
    const token = jwt.sign(
      { userId: newAdmin.id, username: newAdmin.username, role: newAdmin.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    return { user: sanitized, token };
  }

  async login(usernameInput: string, passwordInput: string): Promise<AuthSession> {
    const rawUsername = usernameInput ? usernameInput.trim() : '';
    const lowerUsername = rawUsername.toLowerCase();
    const key = lowerUsername || 'anonymous';

    // Rate Limiting check
    const attempts = failedAttemptsMap.get(key);
    if (attempts && attempts.count >= 5) {
      const elapsed = Date.now() - attempts.lastAttempt;
      if (elapsed < 30000) { // 30 second lock out after 5 failures
        const waitSec = Math.ceil((30000 - elapsed) / 1000);
        throw new AppError(
          `Too many failed login attempts. Please wait ${waitSec} seconds.`,
          ErrorCode.VALIDATION_ERROR,
          429
        );
      } else {
        failedAttemptsMap.delete(key);
      }
    }

    if (!rawUsername || !passwordInput) {
      throw new AppError('Invalid username or password.', ErrorCode.UNAUTHORIZED, 401);
    }

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { username: rawUsername },
          { username: lowerUsername },
        ],
        deletedAt: null,
      },
    });

    if (!user) {
      this.recordFailedAttempt(key);
      throw new AppError('Invalid username or password.', ErrorCode.UNAUTHORIZED, 401);
    }

    const isMatch = await bcrypt.compare(passwordInput, user.passwordHash);
    if (!isMatch) {
      this.recordFailedAttempt(key);
      throw new AppError('Invalid username or password.', ErrorCode.UNAUTHORIZED, 401);
    }

    if (!user.isActive) {
      throw new AppError('This account is inactive. Please contact an administrator.', ErrorCode.FORBIDDEN, 403);
    }

    // Reset failed attempts on success
    failedAttemptsMap.delete(key);

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = jwt.sign(
      { userId: updatedUser.id, username: updatedUser.username, role: updatedUser.role },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    logger.info(`User logged in: ${updatedUser.username} (${updatedUser.role})`);

    return {
      user: sanitizeUser(updatedUser),
      token,
    };
  }

  private recordFailedAttempt(key: string) {
    const current = failedAttemptsMap.get(key) || { count: 0, lastAttempt: Date.now() };
    failedAttemptsMap.set(key, {
      count: current.count + 1,
      lastAttempt: Date.now(),
    });
  }

  async verifySessionToken(token: string): Promise<UserResponse> {
    try {
      const decoded = jwt.verify(token, JWT_SECRET) as { userId: string };
      const user = await prisma.user.findFirst({
        where: { id: decoded.userId, deletedAt: null },
      });

      if (!user) {
        throw new AppError('User account not found', ErrorCode.UNAUTHORIZED, 401);
      }

      if (!user.isActive) {
        throw new AppError('User account is inactive', ErrorCode.FORBIDDEN, 403);
      }

      return sanitizeUser(user);
    } catch (err) {
      if (err instanceof AppError) throw err;
      throw new AppError('Invalid or expired session token', ErrorCode.UNAUTHORIZED, 401);
    }
  }
}

export const authService = new AuthService();
