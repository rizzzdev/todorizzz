import { getDb } from '../indexeddb-base';
import type { AuthPort } from '../../modules/auth/port';
import type { User, Session, AuthSession } from '../../modules/auth/types';
import type { LoginDto, RegisterDto } from '../../modules/auth/dto';
import type { ApiResponse } from '../../modules/common/types';

const SESSION_STORAGE_KEY = 'todolist_session_token';

export class IndexedDbAuthAdapter implements AuthPort {
  async login(dto: LoginDto): Promise<ApiResponse<AuthSession>> {
    try {
      const db = await getDb();
      let user: User | undefined = await db.getFromIndex('users', 'username', dto.username);

      // If user doesn't exist, create default user for convenience in prototype
      if (!user) {
        const now = new Date().toISOString();
        user = {
          id: 'user_demo_' + Math.random().toString(36).substring(2, 7),
          username: dto.username,
          fullName: dto.username === 'demo_user' ? 'Demo User' : dto.username,
          email: `${dto.username}@example.com`,
          passwordHash: 'argon2id_mock_hash',
          role: 'USER',
          createdAt: now,
          updatedAt: now,
          deletedAt: null,
          createdBy: 'system',
          updatedBy: 'system',
          deletedBy: null
        };
        await db.put('users', user);
      }

      const token = 'sess_' + Math.random().toString(36).substring(2, 12) + Date.now().toString(36);
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(); // 7 days
      const now = new Date().toISOString();

      const sessionRecord: Session = {
        id: 'session_' + Math.random().toString(36).substring(2, 9),
        token,
        userId: user.id,
        role: user.role,
        expiresAt,
        createdAt: now,
        updatedAt: now
      };

      await db.put('sessions', sessionRecord);

      if (typeof window !== 'undefined') {
        localStorage.setItem(SESSION_STORAGE_KEY, token);
      }

      const authSession: AuthSession = {
        user: {
          id: user.id,
          username: user.username,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
          deletedAt: user.deletedAt,
          createdBy: user.createdBy,
          updatedBy: user.updatedBy,
          deletedBy: user.deletedBy
        },
        token,
        expiresAt
      };

      return { success: true, data: authSession, message: 'Berhasil masuk' };
    } catch (error) {
      console.error('IndexedDbAuthAdapter.login error:', error);
      return { success: false, data: null as unknown as AuthSession, error: 'Gagal melakukan login' };
    }
  }

  async register(dto: RegisterDto): Promise<ApiResponse<AuthSession>> {
    try {
      const db = await getDb();
      const existing: User | undefined = await db.getFromIndex('users', 'username', dto.username);
      if (existing && existing.deletedAt === null) {
        return { success: false, data: null as unknown as AuthSession, error: 'Username sudah digunakan' };
      }

      const now = new Date().toISOString();
      const newUser: User = {
        id: 'user_' + Math.random().toString(36).substring(2, 9),
        username: dto.username,
        fullName: dto.fullName,
        email: dto.email || null,
        passwordHash: 'argon2id_mock_hash',
        role: 'USER',
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
        createdBy: 'self',
        updatedBy: 'self',
        deletedBy: null
      };

      await db.put('users', newUser);
      return this.login({ username: newUser.username });
    } catch (error) {
      console.error('IndexedDbAuthAdapter.register error:', error);
      return { success: false, data: null as unknown as AuthSession, error: 'Gagal melakukan pendaftaran' };
    }
  }

  async logout(): Promise<ApiResponse<boolean>> {
    try {
      if (typeof window !== 'undefined') {
        const token = localStorage.getItem(SESSION_STORAGE_KEY);
        if (token) {
          const db = await getDb();
          const sessionRecord: Session | undefined = await db.getFromIndex('sessions', 'token', token);
          if (sessionRecord) {
            await db.delete('sessions', sessionRecord.id);
          }
          localStorage.removeItem(SESSION_STORAGE_KEY);
        }
      }
      return { success: true, data: true, message: 'Berhasil keluar' };
    } catch (error) {
      console.error('IndexedDbAuthAdapter.logout error:', error);
      return { success: false, data: false, error: 'Gagal keluar' };
    }
  }

  async getCurrentSession(): Promise<ApiResponse<AuthSession | null>> {
    try {
      if (typeof window === 'undefined') {
        return { success: true, data: null };
      }

      const token = localStorage.getItem(SESSION_STORAGE_KEY);
      if (!token) {
        return { success: true, data: null };
      }

      const db = await getDb();
      const sessionRecord: Session | undefined = await db.getFromIndex('sessions', 'token', token);
      if (!sessionRecord) {
        localStorage.removeItem(SESSION_STORAGE_KEY);
        return { success: true, data: null };
      }

      // Check expiry
      if (new Date(sessionRecord.expiresAt).getTime() < Date.now()) {
        await db.delete('sessions', sessionRecord.id);
        localStorage.removeItem(SESSION_STORAGE_KEY);
        return { success: true, data: null };
      }

      const user: User | undefined = await db.get('users', sessionRecord.userId);
      if (!user) {
        localStorage.removeItem(SESSION_STORAGE_KEY);
        return { success: true, data: null };
      }

      return {
        success: true,
        data: {
          user: {
            id: user.id,
            username: user.username,
            fullName: user.fullName,
            email: user.email,
            role: user.role,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
            deletedAt: user.deletedAt,
            createdBy: user.createdBy,
            updatedBy: user.updatedBy,
            deletedBy: user.deletedBy
          },
          token: sessionRecord.token,
          expiresAt: sessionRecord.expiresAt
        }
      };
    } catch (error) {
      console.error('IndexedDbAuthAdapter.getCurrentSession error:', error);
      return { success: false, data: null, error: 'Gagal memeriksa sesi' };
    }
  }

  async updateProfile(userId: string, data: { fullName?: string; username?: string; password?: string }): Promise<ApiResponse<User>> {
    try {
      const db = await getDb();
      const user: User | undefined = await db.get('users', userId);
      if (!user) {
        return { success: false, data: null as unknown as User, error: 'Pengguna tidak ditemukan' };
      }

      if (data.username && data.username.trim() !== '' && data.username !== user.username) {
        const existing: User | undefined = await db.getFromIndex('users', 'username', data.username.trim());
        if (existing && existing.id !== userId && existing.deletedAt === null) {
          return { success: false, data: null as unknown as User, error: 'Username sudah digunakan oleh akun lain' };
        }
        user.username = data.username.trim();
      }

      if (data.fullName && data.fullName.trim() !== '') {
        user.fullName = data.fullName.trim();
      }

      if (data.password && data.password.trim() !== '') {
        user.passwordHash = 'argon2id_mock_' + data.password;
      }

      user.updatedAt = new Date().toISOString();
      user.updatedBy = user.id;

      await db.put('users', user);

      return {
        success: true,
        data: user,
        message: 'Profil berhasil diperbarui'
      };
    } catch (error) {
      console.error('IndexedDbAuthAdapter.updateProfile error:', error);
      return { success: false, data: null as unknown as User, error: 'Gagal memperbarui profil' };
    }
  }

  async validateSessionToken(token: string): Promise<{ userId: string; role: string; user: Omit<User, 'passwordHash'> } | null> {
    try {
      if (!token || typeof token !== 'string') return null;
      if (typeof window === 'undefined') return null;

      const db = await getDb();
      const sessionRecord: Session | undefined = await db.getFromIndex('sessions', 'token', token);
      if (!sessionRecord) return null;

      if (new Date(sessionRecord.expiresAt).getTime() < Date.now()) {
        await db.delete('sessions', sessionRecord.id);
        return null;
      }

      const user: User | undefined = await db.get('users', sessionRecord.userId);
      if (!user || user.deletedAt !== null) return null;

      return {
        userId: user.id,
        role: user.role,
        user
      };
    } catch (error) {
      console.error('IndexedDbAuthAdapter.validateSessionToken error:', error);
      return null;
    }
  }
}
