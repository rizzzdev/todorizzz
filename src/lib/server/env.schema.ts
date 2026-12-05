import { z } from 'zod';

export const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().optional().default('redis://localhost:6380'),
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET harus minimal 32 karakter'),
  UPLOAD_DIR: z.string().default('./uploads'),
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development')
});

export type Env = z.infer<typeof envSchema>;

let parsedEnv: Env | null = null;

export function getEnv(): Env {
  if (parsedEnv) return parsedEnv;

  const result = envSchema.safeParse(process.env);
  if (!result.success) {
    console.error('❌ Environment Variables Validation Error:', result.error.format());
    throw new Error('Konfigurasi environment variable tidak valid');
  }

  parsedEnv = result.data;
  return parsedEnv;
}
