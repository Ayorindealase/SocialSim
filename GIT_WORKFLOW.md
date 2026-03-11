# SocialSim Git Workflow

## Branch Structure

| Branch    | Purpose                          | Deploys To  |
|-----------|----------------------------------|-------------|
| `develop` | Daily development, feature work  | Dev env     |
| `stage`   | Pre-production testing           | Staging     |
| `main`    | Production releases              | Production  |

Feature branches follow the pattern: `feature/name`, `bugfix/name`, `refactor/name`

---

## Feature Development

```bash
# 1. Start from develop
git checkout develop
git pull origin develop

# 2. Create feature branch
git checkout -b feature/voice-conversation

# 3. Make changes, commit often
git add src/services/voiceService.js
git commit -m "feat(voice): implement OpenAI Realtime WebSocket connection"

# 4. Keep up to date with develop
git fetch origin
git rebase origin/develop

# 5. Push and open PR
git push -u origin feature/voice-conversation
gh pr create --base stage --title "feat: implement voice conversation" --body "Closes #123"
```

---

## Commit Convention

```
<type>(<scope>): <subject>

<body>

<footer>
```

**Types:** `feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`

**Examples:**
```
feat(voice): implement OpenAI Realtime API

- Add WebSocket handler for voice streaming
- Implement server-side VAD (voice activity detection)
- Add transcript saving on session close

Closes #456

fix(auth): handle expired JWT tokens gracefully

Returns 401 with clear error message instead of 500.

Fixes #789
```

---

## Staging → Production Release

```bash
# 1. Verify staging is green at https://staging.socialsim.dev

# 2. Create release branch from stage
git checkout stage
git pull origin stage
git checkout -b release/v1.2.0

# 3. Bump version
npm version minor   # or patch / major

# 4. Push and open PR to main
git push origin release/v1.2.0
gh pr create --base main --title "Release v1.2.0" --body "Release notes..."

# 5. After PR approval and merge → CI/CD auto-deploys with manual approval gate
```

---

## Hotfix (Emergency Production Fix)

```bash
# 1. Branch from main
git checkout main
git pull origin main
git checkout -b hotfix/critical-auth-bug

# 2. Fix the bug
# 3. Test locally
# 4. PR directly to main (skip stage for true emergencies)
gh pr create --base main --title "hotfix: fix critical auth bug"
```

---

## CI/CD Pipeline

```
Push to feature/  → Tests run on PR to stage
Merge to stage    → Tests + Build + Deploy to staging (automatic)
Merge to main     → Tests + Build + Deploy to production (manual approval required)
```

GitHub Actions secrets required:
- `DOCKER_USERNAME`, `DOCKER_PASSWORD`
- `STAGING_HOST`, `STAGING_USER`, `STAGING_SSH_KEY`
- `PROD_HOST`, `PROD_USER`, `PROD_SSH_KEY`
- `SLACK_WEBHOOK_URL`
- `OPENAI_API_KEY_TEST` (for CI tests)
