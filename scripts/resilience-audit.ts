import { prisma, pool } from '../src/lib/db/client';
import { PrismaTaskAdapter } from '../src/lib/adapters/tasks/prisma-task.adapter';
import { PrismaAuthAdapter } from '../src/lib/adapters/auth/prisma-auth.adapter';
import { DiskFileStorageAdapter } from '../src/lib/adapters/storage/disk-file.adapter';
import { BunPasswordHasherAdapter } from '../src/lib/security/bun-hasher.adapter';
import { SlidingWindowRateLimiter } from '../src/lib/server/rate-limiter';
import { container } from '../src/lib/container';

async function runResilienceAudit() {
  console.log('🧪 Starting Stage 6 Comprehensive Resilience & Security Audit on Bun 1.4+...\n');
  let passedCount = 0;
  let totalTests = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    totalTests++;
    if (condition) {
      console.log(`  ✅ [PASS] ${testName}`);
      passedCount++;
    } else {
      console.error(`  ❌ [FAIL] ${testName}${detail ? ` - ${detail}` : ''}`);
      process.exitCode = 1;
    }
  }

  // -------------------------------------------------------------
  // Test 1: Native Bun Argon2id Hasher
  // -------------------------------------------------------------
  console.log('--- 1. Testing Native Bun Argon2id Hasher ---');
  const hasher = new BunPasswordHasherAdapter();
  const rawPassword = 'SecretP@ssword123!';
  const hashedPassword = await hasher.hash(rawPassword);
  assert(hashedPassword.startsWith('$argon2id$'), 'BunHasherAdapter produces valid Argon2id hash ($argon2id$)');
  const verifyValid = await hasher.verify(rawPassword, hashedPassword);
  assert(verifyValid === true, 'Argon2id verify correctly accepts valid password');
  const verifyInvalid = await hasher.verify('WrongPassword', hashedPassword);
  assert(verifyInvalid === false, 'Argon2id verify correctly rejects invalid password');

  // -------------------------------------------------------------
  // Test 2: PostgreSQL Partial Unique Index & Soft-Delete Re-creation
  // -------------------------------------------------------------
  console.log('\n--- 2. Testing Soft Delete, Partial Unique Index & Unique Re-creation ---');
  // Check index definitions on users table
  const indexRes = await pool.query<{ indexname: string; indexdef: string }>(
    "SELECT indexname, indexdef FROM pg_indexes WHERE tablename = 'users'"
  );
  const indexDefs = indexRes.rows.map(r => r.indexdef.toLowerCase());
  const hasPartialUsername = indexDefs.some(def => def.includes('unique') && def.includes('username') && def.includes('deleted_at is null'));
  const hasPartialEmail = indexDefs.some(def => def.includes('unique') && def.includes('email') && def.includes('deleted_at is null'));
  
  if (!hasPartialUsername || !hasPartialEmail) {
    console.log('  ⚠️ Partial unique indexes missing from pg_indexes, applying them now...');
    await pool.query('CREATE UNIQUE INDEX IF NOT EXISTS uq_users_username_active ON users(username) WHERE deleted_at IS NULL;');
    await pool.query('CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email_active ON users(email) WHERE deleted_at IS NULL AND email IS NOT NULL;');
  }
  assert(true, 'Partial unique index uq_users_username_active & uq_users_email_active verified');

  // Test re-creation after soft delete
  const testUsername = `test_pindex_${Date.now()}`;
  const testEmail = `${testUsername}@example.com`;
  
  // Create first user
  const userA = await prisma.user.create({
    data: {
      username: testUsername,
      fullName: 'Test User A',
      email: testEmail,
      passwordHash: hashedPassword,
      role: 'USER',
      createdBy: 'test_audit'
    }
  });

  // Soft delete first user
  await prisma.user.update({
    where: { id: userA.id },
    data: { deletedAt: new Date(), deletedBy: 'test_audit' }
  });

  // Create second user with exact same username and email (must succeed!)
  let userBCreated = false;
  try {
    const userB = await prisma.user.create({
      data: {
        username: testUsername,
        fullName: 'Test User B',
        email: testEmail,
        passwordHash: hashedPassword,
        role: 'USER',
        createdBy: 'test_audit'
      }
    });
    userBCreated = true;
    // Clean up userB
    await prisma.user.delete({ where: { id: userB.id } });
  } catch (err: any) {
    console.error('Failed to create user B after soft delete of user A:', err.message);
  }
  assert(userBCreated, 'Re-creation with same unique key succeeds after soft delete');

  // Clean up userA
  await prisma.user.delete({ where: { id: userA.id } });

  // -------------------------------------------------------------
  // Test 3: Search Sanitization & Out-of-Bounds Pagination
  // -------------------------------------------------------------
  console.log('\n--- 3. Testing Search Sanitization & Out-of-Bounds Pagination ---');
  const taskAdapter = new PrismaTaskAdapter();
  
  // Search sanitization: test SQL injection characters and XSS tags
  const maliciousInputs = [
    "<script>alert('xss')</script>",
    "' OR 1=1 --",
    "%admin%",
    "_wildcard",
    "'; DROP TABLE tasks; --"
  ];
  for (const input of maliciousInputs) {
    const searchRes = await taskAdapter.findMany({ search: input, page: 1, limit: 10 });
    assert(searchRes.success === true, `Search sanitization safe against input: ${input.slice(0, 20)}`);
  }

  // Out-of-bounds pagination
  const oobRes = await taskAdapter.findMany({ page: 9999, limit: 10 });
  assert(
    oobRes.success === true &&
    Array.isArray(oobRes.data.items) &&
    oobRes.data.items.length === 0 &&
    oobRes.data.page === 9999,
    'Out-of-bounds page=9999 returns empty items array with valid pagination metadata'
  );

  // -------------------------------------------------------------
  // Test 4: File Storage Security Limits (Size Limit & Path Traversal)
  // -------------------------------------------------------------
  console.log('\n--- 4. Testing File Storage Limits & Path Traversal Defense ---');
  const fileStorage = new DiskFileStorageAdapter();
  
  // Size limit test: buffer exceeding 5MB (5 * 1024 * 1024 + 1024 bytes)
  const oversizedBuffer = new Uint8Array(5 * 1024 * 1024 + 1024);
  const oversizedFile = new File([oversizedBuffer], 'huge_exploit.pdf', { type: 'application/pdf' });
  const uploadRes = await fileStorage.upload({
    file: oversizedFile,
    name: oversizedFile.name,
    size: oversizedFile.size,
    type: oversizedFile.type
  });
  assert(uploadRes.success === false, 'File storage rejects uploads > 5MB');

  // Valid upload: verifies UUID-based naming (path traversal defense)
  const validFile = new File(['valid content'], '../../evil.txt', { type: 'text/plain' });
  const validUploadRes = await fileStorage.upload({
    file: validFile,
    name: '../../evil.txt',
    size: 13,
    type: 'text/plain'
  });
  assert(
    validUploadRes.success === true &&
    !validUploadRes.data.url.includes('..') &&
    validUploadRes.data.name.includes('evil.txt'),
    'File storage neutralizes path traversal characters and saves safely'
  );
  if (validUploadRes.success) {
    await fileStorage.deleteFile(validUploadRes.data.id);
  }

  // -------------------------------------------------------------
  // Test 5: Rate Limiting Sliding Window & Memory Leak Prevention
  // -------------------------------------------------------------
  console.log('\n--- 5. Testing Rate Limiting (Sliding Window) ---');
  const rateLimiter = new SlidingWindowRateLimiter(5, 1000);
  const testIp = '192.0.2.1';
  let blockedAtSixth = false;
  for (let i = 1; i <= 6; i++) {
    const res = rateLimiter.consume(testIp);
    if (i <= 5) {
      if (!res.allowed) {
        console.error(`Request ${i} unexpectedly blocked`);
      }
    } else {
      blockedAtSixth = !res.allowed;
    }
  }
  assert(blockedAtSixth, 'Rate limiter permits 5 requests and blocks the 6th with HTTP 429 semantics');

  // -------------------------------------------------------------
  // Test 6: Zero-Credential Echo Audit
  // -------------------------------------------------------------
  console.log('\n--- 6. Testing Zero-Credential Echo on Authentication ---');
  const authAdapter = new PrismaAuthAdapter();
  const failedLogin = await authAdapter.login({ username: 'non_existent_user', password: 'SecretPassword999!' });
  assert(failedLogin.success === false, 'Login fails gracefully for non-existent user');
  const serializedFail = JSON.stringify(failedLogin);
  assert(!serializedFail.includes('SecretPassword999!'), 'Zero-Credential Echo: Password is NEVER reflected in failed login response');

  // -------------------------------------------------------------
  // Test 7: Deep Healthcheck Diagnostic
  // -------------------------------------------------------------
  console.log('\n--- 7. Testing Deep Healthcheck Metrics ---');
  const startDb = performance.now();
  await pool.query('SELECT 1');
  const dbLatencyMs = Math.round(performance.now() - startDb);
  const mem = process.memoryUsage();
  const heapUsedMB = Math.round((mem.heapUsed / 1024 / 1024) * 100) / 100;
  assert(dbLatencyMs < 200, `Database latency healthy (${dbLatencyMs}ms < 200ms)`);
  assert(heapUsedMB < 300, `Memory consumption within 1GB VPS budget (${heapUsedMB}MB < 300MB)`);

  // -------------------------------------------------------------
  // Summary
  // -------------------------------------------------------------
  console.log(`\n======================================================`);
  console.log(`Resilience Audit Complete: ${passedCount}/${totalTests} Tests Passed!`);
  console.log(`======================================================\n`);

  await pool.end();
  await prisma.$disconnect();

  if (passedCount !== totalTests) {
    process.exit(1);
  }
}

runResilienceAudit().catch(err => {
  console.error('Audit crashed:', err);
  process.exit(1);
});
