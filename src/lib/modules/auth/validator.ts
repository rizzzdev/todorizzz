import { z } from 'zod';

export const loginSchema = z.object({
  username: z.string().trim().min(3, 'Username minimal 3 karakter').max(50),
  password: z.string().optional()
});

export const registerSchema = z.object({
  username: z.string().trim().min(3, 'Username minimal 3 karakter').max(50),
  fullName: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter').max(100),
  email: z.string().email('Format email tidak valid').nullable().optional(),
  password: z.string().min(6, 'Password minimal 6 karakter').optional()
});

export const updateProfileSchema = z.object({
  username: z.string().trim().min(3, 'Username minimal 3 karakter').max(50).optional(),
  fullName: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter').max(100).optional(),
  password: z.string().min(6, 'Password minimal 6 karakter').optional()
});
