# ── Stage 1: Dependencies ──
FROM node:20-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package.json package-lock.json* .npmrc* ./
COPY prisma ./prisma/

RUN npm ci --legacy-peer-deps

# ── Stage 2: Builder ──
FROM node:20-alpine AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Build-time placeholders only. The database is never reachable during
# `docker build` (the build container isn't on the compose network), so point
# Prisma at a closed local port: queries fail instantly and pages fall back.
# Real credentials come from Dokploy's environment at runtime — never commit them.
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
ENV DATABASE_URL="postgresql://build:build@127.0.0.1:1/build"
ENV POSTGRES_URL="postgresql://build:build@127.0.0.1:1/build"
ENV DATABASE_URI="postgresql://build:build@127.0.0.1:1/build"
ENV PAYLOAD_SECRET="build-time-placeholder-not-used-at-runtime"

# Generate Prisma Client
RUN npx prisma generate

RUN npm run build

# ── Stage 3: Production Runner ──
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
# DATABASE_URL, POSTGRES_URL, DATABASE_URI and PAYLOAD_SECRET are supplied by
# docker-compose from the Dokploy environment.

RUN apk add --no-cache openssl libc6-compat curl bash

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next ./.next
COPY --from=builder --chown=nextjs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nextjs:nodejs /app/package.json ./package.json
COPY --from=builder --chown=nextjs:nodejs /app/prisma ./prisma
COPY --from=builder --chown=nextjs:nodejs /app/scripts ./scripts
COPY --from=builder --chown=nextjs:nodejs /app/src ./src
COPY --from=builder --chown=nextjs:nodejs /app/tsconfig.json ./tsconfig.json
COPY --from=builder --chown=nextjs:nodejs /app/payload.config.ts ./payload.config.ts
COPY --from=builder --chown=nextjs:nodejs /app/next.config.mjs ./next.config.mjs

USER nextjs

EXPOSE 3000

CMD ["sh", "-c", "npx prisma db push --skip-generate && (npx tsx prisma/seed.ts || echo 'Seed skipped or finished') && npm start"]
