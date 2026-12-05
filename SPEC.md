# 📌 Project Spec: Eisenhower Matrix To-Do List

## 1. Problem Statement & Core Job-To-Be-Done
- **Track**: Track 1: Standard Track (3–7 Hari)
- **Target Pengguna & Role**: Single-User Workflow dengan Sistem Registrasi & Autentikasi Mandiri (`USER`)
- **Masalah Utama**: 
  - Kesulitan memilah tugas harian mana yang benar-benar penting dan mendesak, sehingga sering terjebak dalam ilusi produktivitas semu (*busywork*) dan menunda tugas strategis.
  - Sering melewatkan tenggat waktu (*deadline*) karena tidak ada indikator visual urgensi yang jelas.
  - Kurangnya kepuasan emosional/psikologis saat menyelesaikan tugas (*lack of rewarding feedback*), sehingga to-do list terasa membosankan dan melelahkan.
  - Butuh kemampuan melampirkan berkas referensi/tugas (hingga 10 MB) tanpa harus tercecer di berbagai aplikasi perpesanan/folder.
- **Core Job-To-Be-Done**:
  > *"Software ini dibuat agar Pengguna dapat mendaftarkan akun, memetakan dan mengeksekusi tugas menggunakan **Eisenhower Matrix (4 Kuadran)**, memantau deadline secara presisi, melampirkan file pendukung (maks 10 MB), serta merasakan sensasi psikologis yang **lega, memuaskan, dan 'satisfying'** setiap kali menyelesaikan tugas tanpa distraksi fitur bloated."*

---

## 2. Route Architecture & Navigation Layout
- **Pola Route**: Single User dengan rute eksplisit statis (pola `/{menu}` dan `/auth/{operation}`).
- **Daftar Routes Eksplisit**:
  - `/auth/login` : Halaman login aman (Username & Password) dengan proteksi brute-force Redis.
  - `/auth/register` : Halaman pendaftaran akun baru (Username, Full Name, Password).
  - `/auth/logout` : Endpoint terminasi sesi & revocasi cookie HttpOnly.
  - `/` atau `/matrix` : **Tampilan Utama (Eisenhower Matrix 4 Kuadran)**
    - Kuadran 1: *Urgent & Important (Lakukan Segera)*
    - Kuadran 2: *Not Urgent & Important (Jadwalkan / Fokus)*
    - Kuadran 3: *Urgent & Not Important (Delegasikan / Minimalkan)*
    - Kuadran 4: *Not Urgent & Not Important (Eliminasi / Hapus)*
    - Dilengkapi Quick Add Task form di masing-masing header kuadran dan ringkasan daily completion counter.
  - `/tasks` : **Tampilan Daftar (List View)** dengan panel pencarian teks, multi-filter (status, kuadran, deadline), pengurutan, dan pagination standar.
  - `/archive` : Halaman arsip tugas yang telah selesai (`DONE`) dan riwayat penyelesaian tugas.
  - `/settings` : Pengaturan preferensi pengguna (update `fullName`, toggle audio effect "satisfying completion chime", pilihan mode tampilan).

---

## 3. Data Entities, Soft Delete & Actor Attribution

### Entitas 1: `User`
- **Model Name**: `User` ➔ **Table**: `users`
- **Fields**:
  - `id` : String (CUID/UUID, Primary Key)
  - `username` : String (`@db.VarChar(50)`)
  - `fullName` : String (`@db.VarChar(100)`)
  - `email` : String nullable (`@db.VarChar(150)`)
  - `passwordHash` : String (`@db.Text`, Native Bun.password Argon2id)
  - `role` : String (`@db.VarChar(20)`, default: `"USER"`)
- **Audit Timestamps**:
  - `createdAt` : `DateTime @default(now()) @db.Timestamptz(3)`
  - `updatedAt` : `DateTime @updatedAt @db.Timestamptz(3)`
  - `deletedAt` : `DateTime? @db.Timestamptz(3)` (Soft Delete)
- **Actor Attribution**:
  - `createdBy` : `String?`
  - `updatedBy` : `String?`
  - `deletedBy` : `String?`
- **Partial Unique Index**:
  - `username` unik dengan partial index `WHERE deleted_at IS NULL`.
  - `email` unik dengan partial index `WHERE deleted_at IS NULL AND email IS NOT NULL`.

### Entitas 2: `Session`
- **Model Name**: `Session` ➔ **Table**: `sessions`
- **Fields**:
  - `id` : String (CUID/UUID, Primary Key)
  - `token` : String (Unique, Session Token terenkripsi/hash)
  - `userId` : String (FK ke `users.id`, `onDelete: Cascade`)
  - `role` : String (`@db.VarChar(20)`)
  - `expiresAt` : `DateTime @db.Timestamptz(3)`
- **Audit Timestamps**:
  - `createdAt` : `DateTime @default(now()) @db.Timestamptz(3)`
  - `updatedAt` : `DateTime @updatedAt @db.Timestamptz(3)`

### Entitas 3: `Task`
- **Model Name**: `Task` ➔ **Table**: `tasks`
- **Fields**:
  - `id` : String (CUID/UUID, Primary Key)
  - `userId` : String (FK ke `users.id`, `onDelete: Cascade`)
  - `title` : String (`@db.VarChar(255)`)
  - `description` : String nullable (`@db.Text`)
  - `quadrant` : Enum `TaskQuadrant` (DB: `DO_FIRST`, `SCHEDULE`, `DELEGATE`, `ELIMINATE`)
  - `status` : Enum `TaskStatus` (DB: `TODO`, `IN_PROGRESS`, `DONE`, `CANCELLED`)
  - `dueDate` : `DateTime? @db.Timestamptz(3)` (Batas waktu / deadline)
  - `completedAt` : `DateTime? @db.Timestamptz(3)` (Waktu centang selesai)
  - `sortOrder` : Integer (`@default(0)`)
- **Audit Timestamps**:
  - `createdAt` : `DateTime @default(now()) @db.Timestamptz(3)`
  - `updatedAt` : `DateTime @updatedAt @db.Timestamptz(3)`
  - `deletedAt` : `DateTime? @db.Timestamptz(3)` (Soft Delete)
- **Actor Attribution**:
  - `createdBy` : `String?`
  - `updatedBy` : `String?`
  - `deletedBy` : `String?`
- **Enums Mapping (DB English ➔ UI Indonesian)**:
  - `TaskQuadrant`:
    - `DO_FIRST` ➔ "Mendesak & Penting (Lakukan Segera)"
    - `SCHEDULE` ➔ "Tidak Mendesak tapi Penting (Jadwalkan)"
    - `DELEGATE` ➔ "Mendesak tapi Tidak Penting (Delegasikan)"
    - `ELIMINATE` ➔ "Tidak Mendesak & Tidak Penting (Hapus)"
  - `TaskStatus`:
    - `TODO` ➔ "Belum Dikerjakan"
    - `IN_PROGRESS` ➔ "Sedang Berjalan"
    - `DONE` ➔ "Selesai"
    - `CANCELLED` ➔ "Dibatalkan"

### Entitas 4: `TaskAttachment`
- **Model Name**: `TaskAttachment` ➔ **Table**: `task_attachments`
- **Fields**:
  - `id` : String (CUID/UUID, Primary Key)
  - `taskId` : String (FK ke `tasks.id`, `onDelete: Cascade`)
  - `fileName` : String (`@db.VarChar(255)`, nama berkas asli)
  - `fileSize` : Int (Ukuran dalam byte, maks 10.485.760 bytes = 10 MB)
  - `fileType` : String (`@db.VarChar(100)`, MIME type)
  - `filePath` : String (`@db.Text`, relative path di disk server `/app/uploads`)
- **Audit Timestamps**:
  - `createdAt` : `DateTime @default(now()) @db.Timestamptz(3)`
  - `updatedAt` : `DateTime @updatedAt @db.Timestamptz(3)`
  - `deletedAt` : `DateTime? @db.Timestamptz(3)` (Soft Delete)
- **Actor Attribution**:
  - `createdBy` : `String?`
  - `updatedBy` : `String?`
  - `deletedBy` : `String?`

---

## 4. Query, Filter & Pagination Specification
- **Searchable Fields**: `Task.title`, `Task.description`.
- **Filterable Fields**:
  - `status` : `ALL` | `ACTIVE` (`TODO`, `IN_PROGRESS`) | `DONE` | `CANCELLED`.
  - `quadrant` : `ALL` | `DO_FIRST` | `SCHEDULE` | `DELEGATE` | `ELIMINATE`.
  - `dueDateFilter` : `ALL` | `OVERDUE` | `TODAY` | `THIS_WEEK` | `UPCOMING` | `NO_DATE`.
  - `hasAttachment` : `ALL` | `YES` | `NO`.
- **Sortable Fields**:
  - `dueDate ASC` (prioritas terdekat) / `dueDate DESC`
  - `createdAt DESC` (terbaru dibuat)
  - `sortOrder ASC` (urutan kustom)
- **Default Pagination**:
  - **Matrix Board View (`/matrix`)**: Tampilan 4 kuadran, maksimal 20 kartu aktif per kuadran dengan visual scroll container.
  - **List View (`/tasks`)**: Standard pagination: `page` (default: 1), `limit` (default: 10 data/halaman), `sortBy: dueDate`, `sortDir: asc`.

---

## 5. Async Batch Tasks & Lifecycle
- **Status**: Tidak ada proses latar belakang panjang (>3 detik) yang dibutuhkan untuk V1.
- Seluruh mutasi to-do, checklist satisfying completion, dan upload file berukuran $\le$ 10 MB diproses secara sinkron cepat melalui SvelteKit Form Actions dengan umpan balik reaktif instan (Optimistic UI & CUD Toast).

---

## 6. File Storage & Upload Specification (`FileStoragePort`)
- **Supported Formats**:
  - Gambar: `.png`, `.jpg`, `.jpeg`, `.webp`
  - Dokumen: `.pdf`, `.txt`, `.docx`
- **Max File Size**: **10 MB** (10.485.760 bytes per berkas)
- **Storage Target**: Local Disk Storage `/app/uploads` (dikelola via `FileStoragePort` dengan sanitasi UUID nama file dan penangkal *path traversal attack*).
- **Security Control**:
  - Validasi *Magic Bytes* / MIME type di server.
  - Proteksi IDOR saat mengunduh berkas: Hanya pemilik tugas (`task.userId === session.userId`) yang berhak mengunduh lampiran.

---

## 7. Security & Infrastructure Baseline
- **Database Target**: Dedicated database `todolist` pada instance PostgreSQL eksisting (`DATABASE_URL=postgresql://user:pass@host:5432/todolist`).
- **Cache & Rate Limiting**: Dedicated Redis instance (`REDIS_URL=redis://localhost:6379`).
- **Autentikasi & Kriptografi**:
  - Native `Bun.password` dengan algoritma **Argon2id** (`Bun.password.hash(password, { algorithm: "argon2id", memoryCost: 65536, timeCost: 3 })`).
  - Session berbasis HttpOnly Cookie (`session_token` dengan `httpOnly: true`, `sameSite: 'lax'`, `secure: process.env.NODE_ENV === 'production'`).
- **Zero-Credential Echo**:
  - Form action pada rute login dan registrasi **DILARANG KERAS** mengembalikan nilai password mentah pada payload error `fail(400, { username, fullName, message: '...' })`.
- **IDOR Defense & Tenant Isolation**:
  - Setiap query Prisma wajib menyertakan filter kepemilikan data pengguna: `WHERE userId = session.userId AND deletedAt IS NULL`.
- **Rate Limiting**:
  - Maksimal 5 percobaan gagal login/register per menit per IP dengan Redis sliding window/token bucket.
- **Required Environment Variables**:
  - `DATABASE_URL` : PostgreSQL connection string
  - `REDIS_URL` : Redis connection string
  - `SESSION_SECRET` : 64-char random hex string
  - `UPLOAD_DIR` : Path absolut/relatif upload berkas (default: `./uploads`)
  - `PORT` : Port server aplikasi (default: `3000`)
  - `NODE_ENV` : `development` | `production`

---

## 8. Tabel Batasan Fitur (Scope Isolation)

| Fitur In-Scope (Wajib Selesai V1) | Fitur Out-of-Scope (Add-On / V2) |
| :--- | :--- |
| Registrasi akun baru (`/auth/register`) dengan `username`, `fullName`, dan Argon2id | Integrasi Google/GitHub OAuth (SSO) |
| Login akun (`/auth/login`) & Logout aman (`/auth/logout`) dengan HttpOnly cookie | Sistem pemulihan password via email (Forgot Password) |
| Profil dasar & preferensi audio/UX toggle (`/settings`) | Multi-tenant organisasi / pembagian tugas antar-pengguna |
| Eisenhower Matrix Board (4 kuadran visual interaktif) | Integrasi kalender pihak ketiga (Google Calendar sync) |
| Input deadline presisi & status visual (Overdue, Hari Ini, Normal) | Pengingat alarm email / push notifications eksternal |
| **Satisfying Completion UX**: animasi *strikethrough*, spring bouncy check, confetti burst, chime audio opsional, undo toast bar 5 detik, & daily counter | Pelacak waktu produktivitas (*Pomodoro timer*) |
| List view terfilter dengan search, sort, dan pagination (`/tasks`) | Sub-tasks bertingkat tak terbatas (*nested subtasks*) |
| Halaman arsip tugas selesai (`/archive`) | Ekspor / impor rekap PDF/Excel otomatis |
| Upload & unduh lampiran berkas tugas hingga 10 MB (`FileStoragePort`) | Cloud Object Storage (AWS S3 / Cloudflare R2) |
| Soft Delete timestamptz, actor attribution, & partial unique index | Integrasi AI auto-prioritization |

---

## 9. Definition of Done (DoD) V1
- [ ] Rute statis `/auth/login`, `/auth/register`, `/auth/logout`, `/matrix`, `/tasks`, `/archive`, dan `/settings` berfungsi 100%.
- [ ] Seluruh entitas data (`users`, `sessions`, `tasks`, `task_attachments`) menerapkan soft delete `@db.Timestamptz(3)`, jejak pelaku (`createdBy`/`updatedBy`/`deletedBy`), dan partial unique index aktif.
- [ ] Fitur pencarian, multi-filter kuadran/status/deadline, serta pagination berjalan lancar tanpa *glitch*.
- [ ] Interaksi penyelesaian tugas menghasilkan sensasi *satisfying*: animasi coretan luwes, micro-confetti, undo toast bar 5 detik, dan efek audio opsional yang dapat di-toggle.
- [ ] Upload dan unduh lampiran berkas berjalan aman hingga batas 10 MB dengan perlindungan IDOR.
- [ ] Keamanan OWASP terpenuhi: password hashing native Bun Argon2id, zero-credential echo pada form login/register, HttpOnly session cookie, dan rate limiting brute-force aktif.
- [ ] Database PostgreSQL `todolist` dan Redis terisolasi berhasil tersambung pada runtime Bun 1.4+.

---

## 10. Klausul Penambahan Fitur (Scope Defense)
Segala permintaan penambahan fungsionalitas di luar daftar **Fitur In-Scope V1** (seperti fitur kolaborasi multi-user, sinkronisasi Google Calendar, atau sistem Pomodoro) diklasifikasikan sebagai modul *Add-On* terpisah dan akan dijadwalkan pada siklus rilis berikutnya.
