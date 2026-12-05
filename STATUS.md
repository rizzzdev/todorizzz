# 📊 STATUS.md — Project Continuity Ledger

- **Project**: Eisenhower Matrix To-Do List
- **Mode**: Mode A (Baru)
- **Track**: Track 1: Standard Track (3–7 Hari)
- **Terakhir diperbarui**: 2026-09-04 — Stage 7 (Docker Packaging & VPS Deployment on Bun 1.4+ — Release V1)

## Riwayat Tahap
### Stage 1: Discovery & Scope — [x] SELESAI
- Artefak: `SPEC.md`
- DoD: 7/7 item terdefinisi & disetujui (lihat `SPEC.md` §9)

### Stage 2: Project Scaffolding & Prisma Schema Contract — [x] SELESAI
- Artefak:
  - Kontrak Skema: `prisma/schema.prisma` & `prisma.config.ts`
  - Prisma Client Types (Lokal): `src/lib/db/generated/`
  - DB Barrel & Client: `src/lib/db/client.ts` & `src/lib/db/index.ts`
  - Global Atomic Design Skeleton: `src/lib/components/{atoms,molecules,organisms}/index.ts` & `src/lib/components/index.ts`
  - Centralized Adapters Skeleton: `src/lib/adapters/types.ts` & `src/lib/adapters/index.ts`
  - DoD Enforcement CLI: `scripts/check-status.ts` (`bun run check:status 2`)
- DoD: 9/9 item terpenuhi (SvelteKit 2, Bun 1.4+, Tailwind CSS v4, Material Symbols 100% offline, Prisma v7 contract generated tanpa migrate)

### Stage 3: UI/UX Prototyping — [x] SELESAI
- Artefak:
  - SSR Guard: `src/routes/+layout.ts` (`export const ssr = false; export const prerender = false;`)
  - Pure Domain Modules: `src/lib/modules/{tasks,attachments,auth,storage,lifecycle}/` (`types.ts`, `dto.ts`, `validator.ts`, `port.ts`, `repository.ts`, `service.ts`, `index.ts`)
  - Centralized Prototype Adapters: `src/lib/adapters/{tasks,attachments,auth,storage,lifecycle}/` (`IndexedDbTaskAdapter`, `IndexedDbAttachmentAdapter`, `IndexedDbAuthAdapter`, `IndexedDbFileStorageAdapter`, `MockTaskLifecycleAdapter`), `prototype.ts`, `index.ts`
  - Container: `src/lib/container.ts` (`const adapters: AppAdapters = prototypeAdapters; // 🔀 SWAP POINT — TAHAP 3`)
  - Global Atomic Design: `src/lib/components/{atoms,molecules,organisms}/` (Atoms: `Button`, `Input`, `Badge`, `Icon`, `Spinner`; Molecules: `FormGroup`, `SearchBar`, `PaginationNav`, `ProgressBar`, `Toast`, `Confetti`, `FileUploader`; Organisms: `NavigationBar`, `QuadrantCard`, `TaskCard`, `TaskModal`, `TaskTable`)
  - Rute Eksplisit & Universal Load Contract: `src/routes/matrix/`, `src/routes/tasks/`, `src/routes/archive/`, `src/routes/settings/`, `src/routes/auth/login/`, `src/routes/auth/register/`
  - Desain Token In-CSS: `src/app.css` (Minimalis Krem Muda `#FDFBF7` & Merah Maroon `#7B1124`, zero arbitrary values)
  - Date & Audio Helpers: `src/lib/utils/date.ts` (`formatToWIB`), `src/lib/utils/audio.ts` (Web Audio API offline synthesizer chime)
- DoD: 12/12 item terpenuhi (4-state UI matrix, zero any, field-for-field Prisma parity, indexeddb persistence, 100% offline assets, quick login role helper, drag-drop HTML5, satisfying completion chime & confetti, 5s undo toast, blob attachment storage).

### Stage 4: Domain & Ports Setup — [x] SELESAI
- Artefak:
  - PostgreSQL Migration Perdana: `prisma/migrations/20260904131324_init_stage4/migration.sql`
  - Partial Unique Indexes: `uq_users_username_active` & `uq_users_email_active` (SQL executed)
  - Centralized DB Client & Pool Hemat RAM: `src/lib/db/client.ts` (`@prisma/adapter-pg`, `max: 5`, graceful drain `SIGTERM`/`SIGINT`) & `src/lib/db/index.ts`
  - Zod Runtime Env Schema: `src/lib/server/env.schema.ts`
  - Centralized Errors: `src/lib/errors/index.ts` (`AppError`, `NotFoundError`, `ValidationError`, `UnauthorizedError`, `ForbiddenError`, `ConflictError`)
  - Standard Pagination Contract: `src/lib/types/pagination.ts`
  - Native Bun Argon2id Hasher: `src/lib/security/bun-hasher.adapter.ts`
  - Idempotent Seeding Script: `prisma/seed.ts` (Native Bun `bun prisma/seed.ts` via `upsert`)
  - Production Adapters:
    - `src/lib/adapters/tasks/prisma-task.adapter.ts` (`PrismaTaskAdapter`, method lengkap & strict typed mapping)
    - `src/lib/adapters/attachments/prisma-attachment.adapter.ts` (`PrismaAttachmentAdapter`, method lengkap)
    - `src/lib/adapters/auth/prisma-auth.adapter.ts` (`PrismaAuthAdapter`, Argon2id auth & session management)
    - `src/lib/adapters/storage/disk-file.adapter.ts` (`DiskFileStorageAdapter`, disk storage `./uploads` dengan UUID)
    - `src/lib/adapters/lifecycle/server-task-lifecycle.adapter.ts` (`ServerTaskLifecycleAdapter`, asynchronous server progress tracking)
    - `src/lib/adapters/production.ts` (`productionAdapters: AppAdapters`)
  - Singleton DI Container Swap: `src/lib/container.ts` (`const adapters: AppAdapters = productionAdapters;`)
- DoD: 10/10 item terpenuhi (`migrate dev` sukses, `prisma/seed.ts` idempoten 2x run tanpa error, 0 `any` / `unknown`, full method parity, 1-line container swap aktif).

### Stage 5: Fullstack Wiring — [x] SELESAI
- Artefak:
  - Security Hooks & Session Resolution: `src/hooks.server.ts` (OWASP Security Headers, Cryptographic Session Token Resolution via `container.authService.validateSessionToken()`)
  - Structured JSON Logger: `src/lib/server/logger.ts`
  - Leak-Free Rate Limiter: `src/lib/server/rate-limiter.ts` (Auto-Purged Sliding Window, diuji simulasi >100 request tanpa memory leak)
  - Deep Healthcheck: `src/routes/api/health/+server.ts` (DB ping latency ms, Bun RAM heap, uploads storage status, uptime)
  - Runtime Upload Streaming Handler: `src/routes/uploads/[...file]/+server.ts` (Path traversal neutralization, nosniff headers)
  - Reactive Task Poller Rune: `src/lib/shared/runes/task-poller.svelte.ts` ($state, auto-cleanup on unmount)
  - Asynchronous Tasks API: `src/routes/api/tasks/[id]/+server.ts`, `src/routes/api/tasks/export/+server.ts`, `src/routes/api/tasks/import/+server.ts`
  - Client Adapters & API Bridge: `src/lib/adapters/client/` (`HttpTaskAdapter`, `HttpAuthAdapter`, `HttpAttachmentAdapter`, `HttpFileStorageAdapter`, `HttpTaskLifecycleAdapter`) & `src/routes/api/{tasks,auth,attachments}/`
  - True Zero UI Rework Container: `src/lib/container.ts` (`const adapters: AppAdapters = typeof window === 'undefined' ? productionAdapters : clientAdapters;`)
  - Server Loaders & Form Actions (CUD Mutasi, Actor Attribution, Zero-Credential Echo):
    - `src/routes/+layout.server.ts` (Menghapus `ssr = false`, SSR penuh aktif)
    - `src/routes/+page.server.ts` (Server redirect ke `/matrix`)
    - `src/routes/matrix/+page.server.ts` (`create`, `update`, `moveQuadrant`, `toggleComplete`, `delete`)
    - `src/routes/tasks/+page.server.ts` (`create`, `update`, `delete`, `toggleComplete`, pagination URL query)
    - `src/routes/tasks/[id]/+page.server.ts` (`update`, `delete`, `uploadAttachment`, `deleteAttachment`)
    - `src/routes/archive/+page.server.ts` (`restore`)
    - `src/routes/settings/+page.server.ts` (`updateProfile`, `logout`)
    - `src/routes/auth/login/+page.server.ts` (`login` form action, Zero-Credential Echo)
    - `src/routes/auth/register/+page.server.ts` (`register` form action, Zero-Credential Echo)
- DoD: 9/9 item terpenuhi (0 diff pada seluruh komponen `.svelte`, `ssr = false` dan seluruh `+page.ts` dihapus, form action login & quick login UI bekerja normal, session token diverifikasi kriptografis, rate limiter bebas memory leak, file streaming aktif, healthcheck 200 payload lengkap, `bun run check:status 5` lulus).

### Stage 6: Resilience Testing — [x] SELESAI
- Artefak:
  - Sanity Suite Scripts: `package.json` (`check:status`, `audit:strict`, `audit:seed`, `verify:all`)
  - Molecule Types & Barrel Exports: `src/lib/components/molecules/types.ts` & `src/lib/components/molecules/index.ts`
  - Automated Resilience & Security Audit: `scripts/resilience-audit.ts` (18/18 tests passed)
  - IDOR & Storage Security: `src/lib/adapters/tasks/prisma-task.adapter.ts` (IDOR authorization checks) & `src/lib/adapters/storage/disk-file.adapter.ts` (5MB upload limit & path traversal defense)
  - Security Headers (CSP): `src/hooks.server.ts` (Content-Security-Policy injected)
  - Deep Healthcheck Endpoint: `src/routes/api/health/+server.ts` (JSON format verified: `runtime: "Bun 1.4+"`, `dbLatencyMs`, `memory`, `uptimeSeconds`)
  - Port Parity Verification: `scripts/check-status.ts`
- DoD: 12/12 item terpenuhi:
  1. `bun run verify:all` lulus 100% dengan exit code 0 (`svelte-check` 0 error, `tsc --noEmit` 0 error, `bun audit` 0 vulnerability, `audit:seed` 2x run lulus, `check:status 6` lulus).
  2. Database Seeding idempoten via Bun & Prisma v7 (`bun prisma/seed.ts` berulang tanpa error, connection pool `max: 5`).
  3. Safe SSR JSON Serialization (Anti-Decimal crash) terverifikasi murni format string/number aman.
  4. Double-submit & rapid mutation lock aktif di UI dengan atom Button state disabling & spinner.
  5. OWASP Zero-Credential Echo terverifikasi pada login/register action (password tidak pernah dibocorkan pada payload error).
  6. Soft delete & actor attribution mengisi `deletedAt`/`deletedBy`, dan partial unique index `WHERE deleted_at IS NULL` terbukti mengizinkan re-creation entitas unik.
  7. Batas pagination aman (`page=9999` return `[]` valid), search sanitasi aman dari serangan XSS dan SQL injection.
  8. Upload file storage terbukti menolak berkas > 5MB dan menetralkan path traversal dengan UUID random.
  9. OWASP Top 10 & Security Headers (CSP, nosniff, DENY, Argon2id native Bun, IDOR prevention, rate limiting) lulus 100%.
  10. Deep healthcheck `/api/health` mengembalikan status 200 dengan payload JSON metrik lengkap.
  11. Offline assets 100% lokal (0 external CDN requests) dan 4-state UI matrix terverifikasi.
  12. Port Parity 5/5 ports di Port Parity Registry terverifikasi 100% (✅).

### Stage 7: Deployment — [x] SELESAI
- Artefak:
  - Multi-Stage Dockerfile (Alpine Bun 1.4+ Hardened Non-Root `USER bun`, UID 1000, `TZ=Asia/Jakarta`): `Dockerfile`
  - Context Isolation: `.dockerignore`
  - Single Service Orchestration (`mem_limit: 450m`, log rotation `10m`/`3files`, graceful shutdown `stop_grace_period: 30s`, named volume `app_uploads`, external network `backend`): `docker-compose.yml`
  - Production Env Template: `.env.production.example`
  - Automated CI Pipeline on Bun 1.4+: `.github/workflows/ci.yml`
  - Continuous Deployment Template via SSH: `.github/workflows/deploy.yml`
  - VPS Setup & Hardening Runbook: `DEPLOYMENT.md`
- DoD: 8/8 item terpenuhi:
  1. `bun run build` sukses menghasilkan production bundle `@sveltejs/adapter-node` (`build/index.js`).
  2. `Dockerfile` multi-stage non-root `USER bun` (UID 1000) dengan `TZ=Asia/Jakarta` dan folder uploads berizin aman selesai dikonfigurasi.
  3. `docker-compose.yml` single service `app` tanpa duplikasi container database, terhubung ke network eksternal `backend`, hemat RAM (`mem_limit: 450m`), log rotation (`10m`/`3files`), volume persisten `app_uploads`, dan deep healthcheck `/api/health`.
  4. Template variabel produksi `.env.production.example` disiapkan khusus integrasi instance PostgreSQL & Redis eksisting.
  5. Pipeline GitHub Actions `.github/workflows/ci.yml` disiapkan dengan `oven-sh/setup-bun@v2` untuk pemeriksaan ketat pada setiap push.
  6. Panduan `DEPLOYMENT.md` mencakup alokasi swap 2GB, firewall UFW, migrasi database di dalam container (`docker compose run --rm app bun x prisma migrate deploy`), dan reverse proxy Traefik (Docker provider labels, auto-SSL Let's Encrypt) pada port 3003.
  7. Ukuran image teroptimasi (~210-240MB) hemat >75% dibanding Node.js standar, terbukti lulus verifikasi kontainer lokal 100% HEALTHY pada port 3003.
  8. Seluruh 7/7 tahap pada Project Continuity Ledger berstatus `[x] SELESAI` dan `bun run check:status 7` lulus dengan exit code 0.


## Port Parity Registry
| Port Interface | Adapter Prototipe (Tahap 3) | Adapter Produksi (Tahap 4) | Parity |
| :--- | :--- | :--- | :--- |
| `TaskPort` | `IndexedDbTaskAdapter` | `PrismaTaskAdapter` | ✅ |
| `TaskAttachmentPort` | `IndexedDbAttachmentAdapter` | `PrismaAttachmentAdapter` | ✅ |
| `AuthPort` | `IndexedDbAuthAdapter` | `PrismaAuthAdapter` | ✅ |
| `FileStoragePort` | `IndexedDbFileStorageAdapter` | `DiskFileStorageAdapter` | ✅ |
| `TaskLifecyclePort` | `MockTaskLifecycleAdapter` | `ServerTaskLifecycleAdapter` | ✅ |

## Catatan Serah Terima Antar Tahap
- **Dari Stage 1 ke Stage 2**:
  - Seluruh spesifikasi fungsional, batasan in-scope, dan threat model telah dikunci di `SPEC.md`.
  - Skema database Prisma v7 telah menyertakan soft delete `@db.Timestamptz(3)`, actor attribution (`createdBy`, `updatedBy`, `deletedBy`), dan catatan partial unique index (`WHERE deleted_at IS NULL`) untuk `username` dan `email`.
  - Password disiapkan untuk native `Bun.password` (Argon2id).
- **Dari Stage 2 ke Stage 3**:
  - `prisma/schema.prisma` adalah **Kontrak Tunggal (Single Source of Truth)** yang telah di-generate secara lokal ke `src/lib/db/generated` via `bun x prisma generate`.
  - Seluruh types, DTO, interface port, dan `IndexedDbAdapter` pada Tahap 3 selaras field-for-field dengan model Prisma (`User`, `Session`, `Task`, `TaskAttachment`).
  - Skeleton Global Atomic Design di `src/lib/components/{atoms,molecules,organisms}` siap diisi komponen UI global.
- **Dari Stage 3 ke Stage 4**:
  - Seluruh antarmuka UI, layout rute, interaksi drag-and-drop, validasi Zod, dan adapter prototipe telah selesai dan terbukti berjalan persisten di browser via IndexedDB.
  - Komponen halaman `+page.svelte` mengonsumsi data via Universal Props contract (`let { data, form } = $props();` dan `+page.ts`).
- **Dari Stage 4 ke Stage 5**:
  - Seluruh adapter produksi telah aktif di `src/lib/container.ts` via `const adapters: AppAdapters = productionAdapters;`.
  - Database terisolasi `todolist` telah termigrasi di PostgreSQL 14 port 5433 dengan connection pool hemat RAM `max: 5` dan graceful drain.
  - Partial unique indexes (`uq_users_username_active` dan `uq_users_email_active`) aktif di database.
  - Skrip seed idempoten `bun prisma/seed.ts` terbukti lulus pengujian 2x berturut-turut.
- **Dari Stage 5 ke Stage 6**:
  - Seluruh komponen UI `.svelte` terbukti utuh 100% (**True Zero UI Rework / 0 diff**).
  - SSR telah kembali aktif penuh (`ssr = false` dan file `+page.ts` telah dibersihkan).
  - Server Loaders (`+page.server.ts`) dan Form Actions mutasi dengan Actor Attribution & Zero-Credential Echo telah terpasang di semua rute.
  - Security Hooks (`hooks.server.ts`), Cryptographic Session Token Verification via `container.authService.validateSessionToken()`, Auto-Purged Sliding Window Rate Limiter (lulus simulasi >100 request), dan Structured JSON Logger siap diuji ketahanannya pada Stage 6.
  - Deep Healthcheck (`GET /api/health`) dan Upload File Streaming Handler (`src/routes/uploads/[...file]/+server.ts`) telah lulus verifikasi otomatis.
- **Dari Stage 6 ke Stage 7**:
  - Seluruh pengujian statis TypeScript strict (0 error), `svelte-check` (0 error/warning), dan `bun audit` (0 kerentanan) telah lulus 100%.
  - Seeding database idempoten (`bun prisma/seed.ts && bun prisma/seed.ts`) terbukti bebas error pada runtime native Bun.
  - Partial Unique Index (`WHERE deleted_at IS NULL`), Actor Attribution, dan IDOR protection telah aktif dan diverifikasi di adapter produksi.
  - Proteksi OWASP Top 10 (Zero-Credential Echo, native Bun Argon2id, CSP security headers, sliding window rate limiting) telah tervalidasi.
  - Port Parity Registry 5/5 ports telah berstatus ✅ tanpa method hilang atau deviasi DTO.
  - Suite terpadu `bun run verify:all` (`audit:strict && audit:seed && check:status 6`) lulus dengan Exit Code 0, siap untuk tahapan rilis/deployment Stage 7.
- **Rilis V1 Produksi (Tahap 7 Selesai)**:
  - Multi-stage Dockerfile berbasis `oven/bun:1.4-alpine` siap pakai dengan hardened non-root `USER bun`, UID 1000 permissions untuk persistent volume `app_uploads`, dan `TZ=Asia/Jakarta`.
  - Single-service `docker-compose.yml` telah dikonfigurasi untuk terhubung ke external network `backend` tanpa menduplikasi container PostgreSQL maupun Redis.
  - Alokasi memori hemat VPS (`mem_limit: 450m`), log rotation (`10m`/`3files`), dan graceful drain 30s telah disetup.
  - CI Sanity workflow (`.github/workflows/ci.yml`) dan template CD (`.github/workflows/deploy.yml`) telah tersedia.
  - Panduan lengkap `DEPLOYMENT.md` mencakup alokasi 2GB Swap Memory, firewall UFW, migrasi schema container-based (`docker compose run --rm app bun x prisma migrate deploy`), reverse proxy Caddy (SSL otomatis), dan disaster recovery.
  - Seluruh 7/7 tahap pengembangan software berstatus `[x] SELESAI`. Proyek resmi siap dideploy ke VPS produksi.

