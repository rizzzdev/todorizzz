# 🚀 Panduan Deployment VPS & Containerization (Bun 1.4+ & SvelteKit 2)

Panduan operasional lengkap untuk men-deploy aplikasi **Eisenhower Matrix To-Do List** ke VPS spesifikasi rendah (1 vCPU, 1 GB RAM) berbasis **Bun 1.4+**, **Docker Hardening**, **Prisma v7**, dan integrasi ke **Shared Infrastructure (network `backend`)**.

---

## 📊 1. Analisis Ukuran Docker Image & Konsumsi Resource

Aplikasi dikemas menggunakan multi-stage build di atas base image **Alpine Linux Bun 1.4 (`oven/bun:1.4-alpine`)**. Berikut adalah perbandingan teknis ukuran dan efisiensi memori:

### Perbandingan Ukuran Image
| Komponen | Node.js 20 (Debian/Bookworm) | Bun 1.4+ (Alpine Linux) | Penghematan |
| :--- | :--- | :--- | :--- |
| **Base Image** | ~850 MB – 1.1 GB | **~52 MB** (compressed) / **~135 MB** (extracted) | **~85% lebih ramping** |
| **Prisma v7 Engines & Modules** | ~110 MB | **~70 MB** (musl engine) | **~36% lebih kecil** |
| **SvelteKit Server Bundle** | ~8 – 15 MB | **~8 – 15 MB** | Paritas |
| **Total Estimasi Final Image** | **~1.1 GB** | **~210 – 240 MB** | **Hemat ~78% Disk VPS** |

### Perbandingan Penggunaan RAM (Sangat Kritis untuk VPS 1GB)
- **Idle RAM Node.js Engine**: ~110 MB – 160 MB.
- **Idle RAM Bun 1.4+ Engine**: **~40 MB – 65 MB** (Lebih dari 60% lebih hemat).
- **Alokasi Batas Docker Compose**:
  - `mem_limit: 450m` (Batas mutlak agar proses tidak memicu OOM Killer pada OS host).
  - `mem_reservation: 200m` (Garansi memori minimum bagi container).

---

## 🛠️ 2. Inisialisasi Server VPS (1 Core, 1 GB RAM)

Jalankan langkah-langkah berikut di terminal VPS (sebagai user `root` atau `sudo`):

### Langkah 2.1: Buat 2GB Swap Memory (Wajib untuk VPS 1GB)
Mencegah server hang saat proses compile/build atau migrasi Prisma:
```bash
# 1. Alokasikan file swap 2GB
fallocate -l 2G /swapfile
chmod 600 /swapfile

# 2. Format dan aktifkan swap
mkswap /swapfile
swapon /swapfile

# 3. Jadikan permanen saat server reboot
echo '/swapfile none swap sw 0 0' >> /etc/fstab

# 4. Optimasi swappiness (nilai 20 ideal untuk web server hemat RAM)
sysctl vm.swappiness=20
echo 'vm.swappiness=20' >> /etc/sysctl.conf

# 5. Verifikasi
free -h
```

### Langkah 2.2: Setup Firewall (UFW)
Hanya buka port penting agar container aman:
```bash
ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp comment 'SSH'
ufw allow 80/tcp comment 'HTTP'
ufw allow 443/tcp comment 'HTTPS'
ufw enable
```

### Langkah 2.3: Siapkan Docker & Network Bersama `backend`
Pastikan Docker terpasang dan network `backend` sudah dibuat:
```bash
# Pasang Docker jika belum ada
curl -fsSL https://get.docker.com | sh
systemctl enable --now docker

# Buat network 'backend' jika belum ada (tempat PostgreSQL & Redis berjalan)
docker network inspect backend >/dev/null 2>&1 || docker network create backend
```

---

## 📦 3. Langkah Deployment Aplikasi

### Langkah 3.1: Unduh Kode ke VPS
```bash
mkdir -p /opt/todolist
cd /opt/todolist

# Clone repositori Anda:
git clone <URL_REPO_GITHUB> .
```

### Langkah 3.2: Siapkan Environment Variable `.env`
Salin template dan sesuaikan dengan kredensial database Anda:
```bash
cp .env.production.example .env
nano .env
```

Contoh konfigurasi `.env`:
```env
# Hubungkan ke container PostgreSQL eksisting pada network 'backend'
DATABASE_URL="postgresql://postgres:password_anda@postgres:5432/todolist?schema=public&connection_limit=5"

# Hubungkan ke container Redis eksisting pada network 'backend'
REDIS_URL="redis://redis:6379"

# Hasilkan secret acak yang kuat (openssl rand -hex 32)
SESSION_SECRET="6c8b9f7e34a1b2c5d6e7f8a9b0c1d2e3f4a5b6c7d8e9f0a1b2c3d4e5f6a7b8c9"

UPLOAD_DIR="/app/uploads"
PORT=3003
NODE_ENV="production"
TZ="Asia/Jakarta"
APP_DOMAIN="todo.domainanda.com"
```

### Langkah 3.3: Build Container Image
```bash
docker compose build app
```

### Langkah 3.4: Eksekusi Migrasi Database Prisma di dalam Container
> **PENTING**: Selalu jalankan migrasi database di dalam ephemeral container sebelum container aplikasi aktif:
```bash
docker compose run --rm app bun x prisma migrate deploy
```

*(Opsional)* Jika ini instalasi database perdana dan membutuhkan user sistem awal:
```bash
docker compose run --rm app bun prisma/seed.ts
```

### Langkah 3.5: Jalankan Container Aplikasi
```bash
docker compose up -d
```

---

## 🔍 4. Verifikasi & Healthcheck

Jalankan perintah verifikasi ini untuk memastikan sistem berjalan sesuai standar:

```bash
# 1. Periksa status container & alokasi RAM
docker compose ps
docker stats todolist_app --no-stream

# 2. Verifikasi Deep Healthcheck (Wajib HTTP 200)
curl -s http://127.0.0.1:3003/api/health | jq .
# Output yang diharapkan:
# {
#   "status": "healthy",
#   "runtime": "Bun 1.4+",
#   "dbLatencyMs": 1.2,
#   "memory": { ... },
#   "uptimeSeconds": ...
# }

# 3. Verifikasi Hardened Non-Root User (Harus 'bun', bukan 'root')
docker exec todolist_app whoami
# Output: bun

# 4. Verifikasi Timezone (Harus WIB / Asia/Jakarta)
docker exec todolist_app date
```

---

## 🌐 5. Konfigurasi Reverse Proxy (Traefik dengan Docker Provider & Auto-SSL)

Aplikasi telah dikonfigurasi untuk terintegrasi langsung dengan **Traefik Reverse Proxy** melalui Docker provider labels di dalam network bersama `backend`.

### Cara Kerja Integrasi Traefik:
Container `todolist_app` berada dalam network eksternal `backend` (bersama Traefik, PostgreSQL, dan Redis). Traefik membaca Docker labels secara dinamis tanpa perlu restart proxy:

```yaml
labels:
  - "traefik.enable=true"
  - "traefik.http.routers.todolist.rule=Host(`${APP_DOMAIN:-todo.domainanda.com}`)"
  - "traefik.http.routers.todolist.entrypoints=websecure"
  - "traefik.http.routers.todolist.tls.certresolver=letsencrypt"
  - "traefik.http.services.todolist.loadbalancer.server.port=3003"
```

### Contoh Traefik Ingress Stack (`traefik-compose.yml` di VPS):
Jika Anda mengelola Traefik via Docker Compose, pastikan Traefik terhubung ke network `backend`:
```yaml
services:
  traefik:
    image: traefik:v3.1
    container_name: traefik
    restart: unless-stopped
    command:
      - "--providers.docker=true"
      - "--providers.docker.exposedbydefault=false"
      - "--entrypoints.web.address=:80"
      - "--entrypoints.websecure.address=:443"
      - "--certificatesresolvers.letsencrypt.acme.tlschallenge=true"
      - "--certificatesresolvers.letsencrypt.acme.email=admin@domainanda.com"
      - "--certificatesresolvers.letsencrypt.acme.storage=/letsencrypt/acme.json"
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - "/var/run/docker.sock:/var/run/docker.sock:ro"
      - "traefik_acme:/letsencrypt"
    networks:
      - backend

networks:
  backend:
    external: true

volumes:
  traefik_acme:
```

### Konfigurasi Traefik File Provider (Opsional jika tanpa Docker Socket):
Jika Traefik Anda menggunakan dynamic configuration file (`dynamic_conf.yml`):
```yaml
http:
  routers:
    todolist-router:
      rule: "Host(`todo.domainanda.com`)"
      entryPoints:
        - "websecure"
      service: "todolist-service"
      tls:
        certResolver: "letsencrypt"

  services:
    todolist-service:
      loadBalancer:
        servers:
          - url: "http://todolist_app:3003"
```

---

## 🔄 6. Prosedur Update Berkala (Zero-Downtime Routine)

Saat ada pembaruan kode baru di branch `main`:
```bash
cd /opt/todolist
git pull origin main

# 1. Build image baru
docker compose build app

# 2. Jalankan migrasi schema non-destruktif
docker compose run --rm app bun x prisma migrate deploy

# 3. Update container dengan zero-downtime rolling restart
docker compose up -d --no-deps app

# 4. Bersihkan layer image lama yang tidak terpakai
docker image prune -f
```

---

## 🛡️ 7. Disaster Recovery & Troubleshooting

### Melihat Log Real-Time (Rotated 10MB x 3 files):
```bash
docker compose logs -f --tail=100 app
```

### Backup Volume Uploads:
```bash
docker run --rm \
  -v todolist_app_uploads:/data \
  -v $(pwd):/backup \
  alpine tar czf /backup/uploads_backup_$(date +%F).tar.gz -C /data .
```

### Restore Volume Uploads:
```bash
docker run --rm \
  -v todolist_app_uploads:/data \
  -v $(pwd):/backup \
  alpine tar xzf /backup/uploads_backup_YYYY-MM-DD.tar.gz -C /data
```
