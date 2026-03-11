.PHONY: help dev dev-next dev-convex build start lint type-check deploy setup install \
        docker-build docker-up docker-down docker-logs docker-shell docker-dev docker-clean

# ─── Help ─────────────────────────────────────────────────────────────────────
help:
	@echo ""
	@echo "SocialSim — Available Commands"
	@echo "================================"
	@echo ""
	@echo "  LOCAL DEVELOPMENT"
	@echo "  make setup       Create .env.local from .env.example"
	@echo "  make install     Install npm dependencies"
	@echo "  make dev         Start Next.js + Convex dev servers (recommended)"
	@echo "  make dev-next    Start Next.js dev server only"
	@echo "  make dev-convex  Start Convex dev server only"
	@echo ""
	@echo "  BUILD & PRODUCTION"
	@echo "  make build       Build Next.js for production"
	@echo "  make start       Start production Next.js server"
	@echo "  make lint        Run ESLint"
	@echo "  make type-check  Run TypeScript type checker"
	@echo ""
	@echo "  DOCKER (team replication)"
	@echo "  make docker-build  Build production Docker image"
	@echo "  make docker-up     Start production container (http://localhost:3000)"
	@echo "  make docker-down   Stop and remove container"
	@echo "  make docker-logs   Tail container logs"
	@echo "  make docker-shell  Open a shell inside the running container"
	@echo "  make docker-dev    Start hot-reload dev container (Next.js only)"
	@echo "  make docker-clean  Remove image and volumes"
	@echo ""
	@echo "  DEPLOY"
	@echo "  make deploy          Deploy Convex + Vercel (production)"
	@echo "  make deploy-convex   Deploy Convex only"
	@echo "  make deploy-vercel   Deploy Vercel only"
	@echo ""

# ─── Development ──────────────────────────────────────────────────────────────

dev:
	npm run dev

dev-next:
	npm run dev:next

dev-convex:
	npm run dev:convex

# ─── Build & Production ───────────────────────────────────────────────────────

build:
	npm run build

start:
	npm run start

# ─── Code Quality ─────────────────────────────────────────────────────────────

lint:
	npm run lint

type-check:
	npm run type-check

# ─── Setup ────────────────────────────────────────────────────────────────────

setup:
	@if [ ! -f .env.local ]; then \
		cp .env.example .env.local; \
		echo ""; \
		echo "✓ Created .env.local — fill in your keys:"; \
		echo ""; \
		echo "  NEXT_PUBLIC_CONVEX_URL               from: npx convex dev"; \
		echo "  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY    from: clerk.com"; \
		echo "  CLERK_SECRET_KEY                     from: clerk.com"; \
		echo "  CLERK_WEBHOOK_SECRET                 from: clerk.com → Webhooks"; \
		echo "  OPENAI_API_KEY                       from: platform.openai.com"; \
		echo "  TAVUS_API_KEY                        from: platform.tavus.io"; \
		echo ""; \
	else \
		echo ".env.local already exists — skipping"; \
	fi

install:
	npm install

# ─── Docker ───────────────────────────────────────────────────────────────────

# Build the production Docker image
docker-build:
	@echo "→ Building production image…"
	docker compose build

# Start production container (builds if image doesn't exist)
docker-up:
	@if [ ! -f .env.local ]; then \
		echo "⚠  .env.local not found. Run 'make setup' first."; exit 1; \
	fi
	docker compose up --build -d
	@echo ""
	@echo "✓ SocialSim running at http://localhost:3000"
	@echo "  Logs: make docker-logs   Stop: make docker-down"

# Stop and remove the production container
docker-down:
	docker compose down

# Stream production logs
docker-logs:
	docker compose logs -f app

# Open a shell in the running production container
docker-shell:
	docker compose exec app sh

# Start development container with hot-reload (Next.js only)
# Run `npx convex dev` in a separate terminal
docker-dev:
	@if [ ! -f .env.local ]; then \
		echo "⚠  .env.local not found. Run 'make setup' first."; exit 1; \
	fi
	@echo "→ Starting dev container (Next.js hot-reload)…"
	@echo "   Remember to run 'npx convex dev' in another terminal."
	docker compose -f docker-compose.dev.yml up

# Remove image + volumes (full clean slate)
docker-clean:
	docker compose down --rmi local --volumes --remove-orphans
	docker compose -f docker-compose.dev.yml down --rmi local --volumes --remove-orphans

# ─── Deploy ───────────────────────────────────────────────────────────────────

deploy:
	npx convex deploy
	vercel --prod

deploy-convex:
	npx convex deploy

deploy-vercel:
	vercel --prod
