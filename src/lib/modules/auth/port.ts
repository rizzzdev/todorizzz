import type { ApiResponse } from '../common/types';
import type { AuthSession, User } from './types';
import type { LoginDto, RegisterDto } from './dto';

export interface AuthPort {
  login(dto: LoginDto): Promise<ApiResponse<AuthSession>>;
  register(dto: RegisterDto): Promise<ApiResponse<AuthSession>>;
  logout(): Promise<ApiResponse<boolean>>;
  getCurrentSession(): Promise<ApiResponse<AuthSession | null>>;
  updateProfile(userId: string, data: { fullName?: string; username?: string; password?: string }): Promise<ApiResponse<User>>;
  validateSessionToken(token: string): Promise<{ userId: string; role: string; user: Omit<User, 'passwordHash'> } | null>;
}

