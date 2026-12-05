/**
 * Entitas User & Session selaras model prisma/schema.prisma
 */
export interface User {
  id: string;
  username: string;
  fullName: string;
  email: string | null;
  passwordHash: string;
  role: string;

  // Audit Timestamps
  createdAt: Date | string;
  updatedAt: Date | string;
  deletedAt: Date | string | null;

  // Actor Attribution
  createdBy: string | null;
  updatedBy: string | null;
  deletedBy: string | null;
}

export interface Session {
  id: string;
  token: string;
  userId: string;
  role: string;
  expiresAt: Date | string;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface AuthSession {
  user: Omit<User, 'passwordHash'>;
  token: string;
  expiresAt: Date | string;
}
