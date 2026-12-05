import type { AuthPort } from '../../modules/auth/port';
import type { User, AuthSession } from '../../modules/auth/types';
import type { LoginDto, RegisterDto } from '../../modules/auth/dto';
import type { ApiResponse } from '../../modules/common/types';

export class HttpAuthAdapter implements AuthPort {
  async login(dto: LoginDto): Promise<ApiResponse<AuthSession>> {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto)
    });
    return response.json();
  }

  async register(dto: RegisterDto): Promise<ApiResponse<AuthSession>> {
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(dto)
    });
    return response.json();
  }

  async logout(): Promise<ApiResponse<boolean>> {
    const response = await fetch('/api/auth/logout', {
      method: 'POST'
    });
    return response.json();
  }

  async getCurrentSession(): Promise<ApiResponse<AuthSession | null>> {
    const response = await fetch('/api/auth/session');
    return response.json();
  }

  async updateProfile(
    userId: string,
    data: { fullName?: string; username?: string; password?: string }
  ): Promise<ApiResponse<User>> {
    const response = await fetch('/api/auth/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return response.json();
  }

  async validateSessionToken(token: string): Promise<{ userId: string; role: string; user: Omit<User, 'passwordHash'> } | null> {
    const response = await fetch('/api/auth/session');
    const json = await response.json();
    if (json.success && json.data) {
      return {
        userId: json.data.user.id,
        role: json.data.user.role,
        user: json.data.user
      };
    }
    return null;
  }
}
