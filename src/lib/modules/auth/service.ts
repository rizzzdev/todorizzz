import type { AuthRepository } from './repository';
import type { AuthSession, User } from './types';
import type { LoginDto, RegisterDto, UpdateProfileDto } from './dto';
import type { ApiResponse } from '../common/types';
import { loginSchema, registerSchema, updateProfileSchema } from './validator';

export class AuthService {
  constructor(private readonly repository: AuthRepository) {}

  async login(dto: LoginDto): Promise<ApiResponse<AuthSession>> {
    const validation = loginSchema.safeParse(dto);
    if (!validation.success) {
      const errorMsg = validation.error.issues.map((issue) => issue.message).join(', ');
      return { success: false, data: null as unknown as AuthSession, error: errorMsg };
    }
    return this.repository.login(dto);
  }

  async register(dto: RegisterDto): Promise<ApiResponse<AuthSession>> {
    const validation = registerSchema.safeParse(dto);
    if (!validation.success) {
      const errorMsg = validation.error.issues.map((issue) => issue.message).join(', ');
      return { success: false, data: null as unknown as AuthSession, error: errorMsg };
    }
    return this.repository.register(dto);
  }

  async logout(): Promise<ApiResponse<boolean>> {
    return this.repository.logout();
  }

  async getCurrentSession(): Promise<ApiResponse<AuthSession | null>> {
    return this.repository.getCurrentSession();
  }

  async updateProfile(userId: string, dto: UpdateProfileDto): Promise<ApiResponse<User>> {
    if (!userId || userId.trim() === '') {
      return { success: false, data: null as unknown as User, error: 'User ID tidak valid' };
    }
    const validation = updateProfileSchema.safeParse(dto);
    if (!validation.success) {
      const errorMsg = validation.error.issues.map((issue) => issue.message).join(', ');
      return { success: false, data: null as unknown as User, error: errorMsg };
    }
    return this.repository.updateProfile(userId, validation.data);
  }

  async validateSessionToken(token: string): Promise<{ userId: string; role: string; user: Omit<User, 'passwordHash'> } | null> {
    if (!token || typeof token !== 'string' || token.trim() === '') {
      return null;
    }
    return this.repository.validateSessionToken(token.trim());
  }
}
