import type { AuthPort } from './port';
import type { AuthSession } from './types';
import type { LoginDto, RegisterDto } from './dto';
import type { ApiResponse } from '../common/types';

export class AuthRepository {
  constructor(private readonly adapter: AuthPort) {}

  async login(dto: LoginDto): Promise<ApiResponse<AuthSession>> {
    return this.adapter.login(dto);
  }

  async register(dto: RegisterDto): Promise<ApiResponse<AuthSession>> {
    return this.adapter.register(dto);
  }

  async logout(): Promise<ApiResponse<boolean>> {
    return this.adapter.logout();
  }

  async getCurrentSession(): Promise<ApiResponse<AuthSession | null>> {
    return this.adapter.getCurrentSession();
  }

  async updateProfile(userId: string, data: { fullName?: string; username?: string; password?: string }) {
    return this.adapter.updateProfile(userId, data);
  }

  async validateSessionToken(token: string) {
    return this.adapter.validateSessionToken(token);
  }
}

