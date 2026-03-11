# SocialSim

**AI Flight Simulator for Real-Life Social Situations**

SocialSim helps autistic adults practice social skills in a safe, judgment-free environment powered by AI.

## Quick Start

### Prerequisites
- Docker and Docker Compose
- An OpenAI API key

### Setup

```bash
# Create local environment file
make setup

# Edit .env.local and add your OPENAI_API_KEY
nano .env.local

# Start all services
make up

# Run database migrations
make migrate
```

**Services:**
| Service    | URL                          |
|------------|------------------------------|
| API        | http://localhost:8000        |
| API Health | http://localhost:8000/health |
| Grafana    | http://localhost:3001        |
| Prometheus | http://localhost:9090        |

Default Grafana credentials: `admin` / `admin`

---

## API Endpoints

### Authentication
```
POST /api/auth/register    Register new user
POST /api/auth/login       Login and get JWT token
GET  /api/users/me         Get current user profile
```

### Scenarios
```
GET  /api/scenarios/types          List available scenario types
POST /api/scenarios/generate       Generate a new scenario
GET  /api/scenarios                List user's scenarios
GET  /api/scenarios/:id            Get specific scenario
```

### Sessions
```
POST /api/sessions                 Start a new session
GET  /api/sessions                 List user's sessions
GET  /api/sessions/:id             Get session details
POST /api/sessions/:id/chat        Send message in text session
POST /api/sessions/:id/complete    Complete session & generate feedback
POST /api/sessions/:id/abandon     Abandon session
GET  /api/sessions/:id/feedback    Get Social Replay feedback
```

### Voice (WebSocket)
```
WS /api/voice?sessionId=<id>&token=<jwt>   Real-time voice session
```

---

## Development Commands

```bash
make up           # Start all services
make down         # Stop all services
make logs         # View all logs
make logs-api     # View API logs only
make migrate      # Run database migrations
make test         # Run unit tests
make test-int     # Run integration tests
make shell        # Open shell in API container
make db-shell     # Open PostgreSQL CLI
make redis-cli    # Open Redis CLI
make clean        # Remove all containers and volumes
```

---

## Architecture

```
┌──────────────────────────────────────────────┐
│            Nginx (Port 80/443)               │
│    Rate limiting, SSL, WebSocket proxy       │
└──────────────────┬───────────────────────────┘
                   │
┌──────────────────▼───────────────────────────┐
│          Node.js API (Port 3000)             │
│   Express + WebSocket + OpenAI Integration  │
└──────┬────────────────┬──────────┬───────────┘
       │                │          │
┌──────▼──────┐  ┌──────▼───┐  ┌──▼────────────┐
│ PostgreSQL  │  │  Redis   │  │  OpenAI API   │
│  (Port 5432)│  │(Port 6379)│  │ GPT-4o +     │
└─────────────┘  └──────────┘  │ Realtime API  │
                                └───────────────┘
```

## Branching Strategy

```
feature/xxx  →  stage  →  main
                  ↓            ↓
           auto-deploy    manual approval
            to staging     → production
```

## Environment Variables

Copy `.env.example` to `.env.local` and configure:
- `OPENAI_API_KEY` — Required for all AI features
- `JWT_SECRET` — Change this in production
- All other values have sensible development defaults

See `.env.example` for the full list.
