export type UserRole = 'ADMIN' | 'STAFF';

export interface UserResponse {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSession {
  user: UserResponse;
  token: string;
}

export interface SetupStatusResponse {
  hasUsers: boolean;
}
