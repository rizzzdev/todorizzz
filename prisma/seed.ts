import { PrismaClient } from '../src/lib/db/generated/client.js';
import pg from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';

const connectionString =
  process.env.DATABASE_URL || 'postgresql://postgres:nightwitch96@localhost:5433/todolist';

const pool = new pg.Pool({
  connectionString,
  max: 5
});

const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function seed() {
  console.log('🌱 Menjalankan skrip database seed idempoten via Bun 1.4+...');

  const systemUserId = 'usr_system_root_001';
  const now = new Date();

  // Hash password menggunakan native Bun Argon2id
  let passwordHash = 'argon2id_system_root';
  if (typeof Bun !== 'undefined' && Bun.password) {
    passwordHash = await Bun.password.hash('AdminPassword123!', {
      algorithm: 'argon2id',
      memoryCost: 65536,
      timeCost: 2
    });
  }

  // Idempotent upsert user sistem dasar
  const systemUser = await prisma.user.upsert({
    where: { id: systemUserId },
    update: {
      updatedAt: now,
      updatedBy: 'system_seed'
    },
    create: {
      id: systemUserId,
      username: 'system',
      fullName: 'System Administrator',
      email: 'system@eisenhower.local',
      passwordHash,
      role: 'ADMIN',
      createdAt: now,
      updatedAt: now,
      createdBy: 'system_seed'
    }
  });

  console.log(`✅ User sistem terverifikasi (ID: ${systemUser.id}, Username: ${systemUser.username})`);
  console.log('✨ Seeding selesai secara idempoten tanpa error!');
}

seed()
  .catch((error: unknown) => {
    console.error('❌ Error saat menjalankan seed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
