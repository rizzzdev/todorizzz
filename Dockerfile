# Stage 1: Build & Dependencies
FROM oven/bun:1.4-alpine AS builder
WORKDIR /app

# Salin konfigurasi dependensi dan skema Prisma
COPY package*.json bun.lock* ./
COPY prisma ./prisma/

# Install dependensi secara deterministik & generate Prisma Client v7
RUN bun install --frozen-lockfile
RUN bun x prisma generate

# Salin seluruh source code & build bundle SvelteKit untuk production
COPY . .
RUN bun run build

# Stage 2: Production Runner (Hardened Non-Root)
FROM oven/bun:1.4-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3003
ENV TZ=Asia/Jakarta

# Pasang tzdata & curl agar timezone Asia/Jakarta dan healthcheck aktif di Alpine, serta siapkan folder uploads
RUN apk add --no-cache tzdata curl && \
    mkdir -p /app/uploads && \
    chown -R bun:bun /app/uploads

# Beralih ke pengguna non-root bun demi keamanan kontainer
USER bun

# Salin artefak esensial dari stage builder dengan ownership bun:bun
COPY --chown=bun:bun --from=builder /app/package*.json /app/bun.lock* ./
COPY --chown=bun:bun --from=builder /app/node_modules ./node_modules
COPY --chown=bun:bun --from=builder /app/build ./build
COPY --chown=bun:bun --from=builder /app/prisma ./prisma
COPY --chown=bun:bun --from=builder /app/prisma.config.ts ./prisma.config.ts
COPY --chown=bun:bun --from=builder /app/src/lib/db/generated ./src/lib/db/generated

EXPOSE 3003

# Jalankan server SvelteKit via runtime Bun
CMD ["bun", "build/index.js"]
