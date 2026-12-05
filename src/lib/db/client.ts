import pg from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const connectionString =
  process.env.DATABASE_URL || 'postgresql://postgres:nightwitch96@localhost:5433/todolist';

// Pool hemat RAM (max: 5 koneksi) sesuai standar Stage 4
export const pool = new pg.Pool({
  connectionString,
  max: 5,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000
});

const adapter = new PrismaPg(pool);

declare global {
  var __prismaInstance: PrismaClient | undefined;
}

export const prisma: PrismaClient =
  globalThis.__prismaInstance ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== 'production') {
  globalThis.__prismaInstance = prisma;
}

// Graceful connection pool drain pada SIGTERM / SIGINT
async function gracefulDrain(): Promise<void> {
  try {
    await prisma.$disconnect();
    await pool.end();
  } catch (error: unknown) {
    console.error('Error saat menutup koneksi pool database:', error);
  }
}

if (typeof process !== 'undefined' && process.on) {
  process.on('SIGTERM', gracefulDrain);
  process.on('SIGINT', gracefulDrain);
}
