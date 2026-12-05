import { prisma } from '../../db/client';
import type { AuthPort } from '../../modules/auth/port';
import type { User, AuthSession } from '../../modules/auth/types';
import type { LoginDto, RegisterDto } from '../../modules/auth/dto';
import type { ApiResponse } from '../../modules/common/types';
import { BunPasswordHasherAdapter } from '../../security/bun-hasher.adapter';
import type { User as PrismaUser } from '@prisma/client';

const SESSION_STORAGE_KEY = 'todolist_session_token';

function mapUser(raw: PrismaUser): User {
  return {
    id: raw.id,
    username: raw.username,
    fullName: raw.fullName,
    email: raw.email,
    passwordHash: raw.passwordHash,
    role: raw.role,
    createdAt: raw.createdAt.toISOString(),
    updatedAt: raw.updatedAt.toISOString(),
    deletedAt: raw.deletedAt ? raw.deletedAt.toISOString() : null,
    createdBy: raw.createdBy,
    updatedBy: raw.updatedBy,
    deletedBy: raw.deletedBy
  };
}

export class PrismaAuthAdapter implements AuthPort {
  private hasher: BunPasswordHasherAdapter;

  constructor(hasher?: BunPasswordHasherAdapter) {
    this.hasher = hasher ?? new BunPasswordHasherAdapter();
  }

  async login(dto: LoginDto): Promise<ApiResponse<AuthSession>> {
    try {
      const user = await prisma.user.findFirst({
        where: {
          username: dto.username,
          deletedAt: null
        }
      });

      if (!user) {
        return {
          success: false,
          data: {
            user: {
              id: '',
              username: '',
              fullName: '',
              email: null,
              role: 'USER',
              createdAt: '',
              updatedAt: '',
              deletedAt: null,
              createdBy: null,
              updatedBy: null,
              deletedBy: null
            },
            token: '',
            expiresAt: ''
          },
          error: 'Nama pengguna atau kata sandi tidak valid'
        };
      }

      if (dto.password) {
        const isValid = await this.hasher.verify(dto.password, user.passwordHash);
        if (!isValid) {
          return {
            success: false,
            data: {
              user: {
                id: '',
                username: '',
                fullName: '',
                email: null,
                role: 'USER',
                createdAt: '',
                updatedAt: '',
                deletedAt: null,
                createdBy: null,
                updatedBy: null,
                deletedBy: null
              },
              token: '',
              expiresAt: ''
            },
            error: 'Kata sandi tidak sesuai'
          };
        }
      }

      const randomBytes = Array.from(crypto.getRandomValues(new Uint8Array(24)))
        .map((byteItem) => byteItem.toString(16).padStart(2, '0'))
        .join('');
      const token = 'sess_' + randomBytes;
      const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 hari
      const now = new Date();

      await prisma.session.create({
        data: {
          token,
          userId: user.id,
          role: user.role,
          expiresAt,
          createdAt: now,
          updatedAt: now
        }
      });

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
          createdAt: user.createdAt.toISOString(),
          updatedAt: user.updatedAt.toISOString(),
          deletedAt: user.deletedAt ? user.deletedAt.toISOString() : null,
          createdBy: user.createdBy,
          updatedBy: user.updatedBy,
          deletedBy: user.deletedBy
        },
        token,
        expiresAt: expiresAt.toISOString()
      };

      return { success: true, data: authSession, message: 'Berhasil masuk' };
    } catch (error: unknown) {
      console.error('PrismaAuthAdapter.login error:', error);
      return {
        success: false,
        data: {
          user: {
            id: '',
            username: '',
            fullName: '',
            email: null,
            role: 'USER',
            createdAt: '',
            updatedAt: '',
            deletedAt: null,
            createdBy: null,
            updatedBy: null,
            deletedBy: null
          },
          token: '',
          expiresAt: ''
        },
        error: 'Terjadi kesalahan saat proses login'
      };
    }
  }

  async register(dto: RegisterDto): Promise<ApiResponse<AuthSession>> {
    try {
      const existing = await prisma.user.findFirst({
        where: {
          username: dto.username,
          deletedAt: null
        }
      });

      if (existing) {
        return {
          success: false,
          data: {
            user: {
              id: '',
              username: '',
              fullName: '',
              email: null,
              role: 'USER',
              createdAt: '',
              updatedAt: '',
              deletedAt: null,
              createdBy: null,
              updatedBy: null,
              deletedBy: null
            },
            token: '',
            expiresAt: ''
          },
          error: 'Nama pengguna sudah terdaftar'
        };
      }

      const passwordToHash = dto.password || 'DefaultPassword123!';
      const passwordHash = await this.hasher.hash(passwordToHash);
      const now = new Date();

      await prisma.user.create({
        data: {
          username: dto.username,
          fullName: dto.fullName,
          email: dto.email ?? null,
          passwordHash,
          role: 'USER',
          createdAt: now,
          updatedAt: now,
          createdBy: 'self'
        }
      });

      return this.login({ username: dto.username, password: dto.password });
    } catch (error: unknown) {
      console.error('PrismaAuthAdapter.register error:', error);
      return {
        success: false,
        data: {
          user: {
            id: '',
            username: '',
            fullName: '',
            email: null,
            role: 'USER',
            createdAt: '',
            updatedAt: '',
            deletedAt: null,
            createdBy: null,
            updatedBy: null,
            deletedBy: null
          },
          token: '',
          expiresAt: ''
        },
        error: 'Pendaftaran gagal'
      };
    }
  }

  async logout(): Promise<ApiResponse<boolean>> {
    try {
      if (typeof window !== 'undefined') {
        const token = localStorage.getItem(SESSION_STORAGE_KEY);
        if (token) {
          await prisma.session.deleteMany({ where: { token } });
          localStorage.removeItem(SESSION_STORAGE_KEY);
        }
      }
      return { success: true, data: true, message: 'Berhasil keluar' };
    } catch (error: unknown) {
      console.error('PrismaAuthAdapter.logout error:', error);
      return { success: false, data: false, error: 'Gagal keluar dari akun' };
    }
  }

  async getCurrentSession(): Promise<ApiResponse<AuthSession | null>> {
    try {
      let token: string | null = null;
      if (typeof window !== 'undefined') {
        token = localStorage.getItem(SESSION_STORAGE_KEY);
      }

      if (!token) {
        return { success: true, data: null };
      }

      const session = await prisma.session.findUnique({
        where: { token },
        include: { user: true }
      });

      if (!session) {
        if (typeof window !== 'undefined') {
          localStorage.removeItem(SESSION_STORAGE_KEY);
        }
        return { success: true, data: null };
      }

      // Periksa masa berlaku sesi
      if (session.expiresAt.getTime() < Date.now() || session.user.deletedAt !== null) {
        await prisma.session.delete({ where: { id: session.id } });
        if (typeof window !== 'undefined') {
          localStorage.removeItem(SESSION_STORAGE_KEY);
        }
        return { success: true, data: null };
      }

      const authSession: AuthSession = {
        user: {
          id: session.user.id,
          username: session.user.username,
          fullName: session.user.fullName,
          email: session.user.email,
          role: session.user.role,
          createdAt: session.user.createdAt.toISOString(),
          updatedAt: session.user.updatedAt.toISOString(),
          deletedAt: null,
          createdBy: session.user.createdBy,
          updatedBy: session.user.updatedBy,
          deletedBy: session.user.deletedBy
        },
        token: session.token,
        expiresAt: session.expiresAt.toISOString()
      };

      return { success: true, data: authSession };
    } catch (error: unknown) {
      console.error('PrismaAuthAdapter.getCurrentSession error:', error);
      return { success: false, data: null, error: 'Gagal memverifikasi sesi aktif' };
    }
  }

  async updateProfile(
    userId: string,
    data: { fullName?: string; username?: string; password?: string }
  ): Promise<ApiResponse<User>> {
    try {
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user || user.deletedAt !== null) {
        return {
          success: false,
          data: {
            id: userId,
            username: '',
            fullName: '',
            email: null,
            passwordHash: '',
            role: 'USER',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            deletedAt: null,
            createdBy: null,
            updatedBy: null,
            deletedBy: null
          },
          error: 'Pengguna tidak ditemukan'
        };
      }

      const updateData: { fullName?: string; username?: string; passwordHash?: string; updatedAt: Date; updatedBy: string } = {
        updatedAt: new Date(),
        updatedBy: userId
      };

      if (data.username && data.username.trim() !== '' && data.username !== user.username) {
        const existing = await prisma.user.findFirst({
          where: {
            username: data.username.trim(),
            deletedAt: null,
            NOT: { id: userId }
          }
        });
        if (existing) {
          return {
            success: false,
            data: mapUser(user),
            error: 'Nama pengguna sudah digunakan oleh akun lain'
          };
        }
        updateData.username = data.username.trim();
      }

      if (data.fullName && data.fullName.trim() !== '') {
        updateData.fullName = data.fullName.trim();
      }

      if (data.password && data.password.trim() !== '') {
        updateData.passwordHash = await this.hasher.hash(data.password.trim());
      }

      const updated = await prisma.user.update({
        where: { id: userId },
        data: updateData
      });

      return { success: true, data: mapUser(updated), message: 'Profil berhasil diperbarui' };
    } catch (error: unknown) {
      console.error('PrismaAuthAdapter.updateProfile error:', error);
      return {
        success: false,
        data: {
          id: userId,
          username: '',
          fullName: '',
          email: null,
          passwordHash: '',
          role: 'USER',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          deletedAt: null,
          createdBy: null,
          updatedBy: null,
          deletedBy: null
        },
        error: 'Gagal memperbarui profil pengguna'
      };
    }
  }

  async validateSessionToken(token: string): Promise<{ userId: string; role: string; user: Omit<User, 'passwordHash'> } | null> {
    try {
      if (!token || typeof token !== 'string') return null;

      const session = await prisma.session.findUnique({
        where: { token },
        include: { user: true }
      });

      if (!session) return null;

      // Cek kadaluarsa atau soft-delete user
      if (session.expiresAt.getTime() < Date.now() || session.user.deletedAt !== null) {
        await prisma.session.delete({ where: { id: session.id } }).catch(() => {});
        return null;
      }

      return {
        userId: session.user.id,
        role: session.user.role,
        user: mapUser(session.user)
      };
    } catch (error: unknown) {
      console.error('PrismaAuthAdapter.validateSessionToken error:', error);
      return null;
    }
  }
}
