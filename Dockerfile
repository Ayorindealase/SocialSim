# ─────────────────────────────────────────────────────────────────────────────
# SocialSim — Multi-stage Dockerfile
#
# Services used (all cloud-hosted — no local containers needed):
#   • Convex   → NEXT_PUBLIC_CONVEX_URL
#   • Clerk    → NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY + CLERK_SECRET_KEY
#   • OpenAI   → OPENAI_API_KEY
#   • Tavus    → TAVUS_API_KEY
#
# Build:   docker build -t socialsim .
# Run:     docker run -p 3000:3000 --env-file .env.local socialsim
# Compose: docker compose up
# ─────────────────────────────────────────────────────────────────────────────

# ── Stage 1: Install ALL dependencies (including dev, needed for codegen/build)
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci


# ── Stage 2: Generate types + build Next.js ───────────────────────────────────
FROM node:20-alpine AS builder
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Generate Convex TypeScript types from the local schema.
# This reads convex/*.ts locally — no network call or login required.
RUN npx convex codegen

# Build Next.js (standalone output for a lean runtime image)
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build


# ── Stage 3: Lean production runner ───────────────────────────────────────────
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# Non-root user for security
RUN addgroup --system --gid 1001 nodejs \
 && adduser  --system --uid 1001 nextjs

# Static assets
COPY --from=builder /app/public ./public

# Standalone server (includes only what's needed to run)
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static    ./.next/static

USER nextjs
EXPOSE 3000

# next.config.ts output:"standalone" generates server.js
CMD ["node", "server.js"]
