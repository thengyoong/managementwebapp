# Module 0 — Quickstart

## Prerequisites
- Node ≥ 20, pnpm ≥ 9
- Docker Desktop running

## 1. Install dependencies
```bash
pnpm install
```

## 2. Start infrastructure (Postgres, Redis, Kafka)
```bash
docker compose up -d
```
Wait ~15s for Postgres to be healthy.

## 3. Run database migration
```bash
pnpm db:migrate
```

## 4. Seed test data
```bash
pnpm db:seed
```

Credentials created:
| Role           | Email                              | Password          |
|----------------|------------------------------------|-------------------|
| HQ Admin       | admin@fnb.local                    | Admin@123456      |
| Outlet Manager | manager.klcc@fnb.local             | Manager@123456    |
| Franchisee     | franchisee.bangsar@fnb.local       | Franchise@123456  |

## 5. Start services (3 terminals)

**IAM Service** (port 3001):
```bash
cd apps/iam-service && pnpm dev
```

**Admin Service** (port 3002):
```bash
cd apps/admin-service && pnpm dev
```

**Web Dashboard** (port 3000):
```bash
cd apps/web && pnpm dev
```

## 6. Demo gate

Open http://localhost:3000 → login with `admin@fnb.local / Admin@123456`

You should see the dashboard with 70 permissions loaded from the JWT.

### API smoke test (curl)
```bash
# Login
curl -s -X POST http://localhost:3001/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@fnb.local","password":"Admin@123456"}' | jq .

# Get me (replace TOKEN)
curl -s http://localhost:3001/api/v1/auth/me \
  -H "Authorization: Bearer TOKEN" | jq .

# List outlets (admin service)
curl -s http://localhost:3002/api/v1/outlets \
  -H "Authorization: Bearer TOKEN" | jq .

# List outlets — franchised only
curl -s "http://localhost:3002/api/v1/outlets?outletType=franchised" \
  -H "Authorization: Bearer TOKEN" | jq .
```

### Swagger UIs
- IAM Service:   http://localhost:3001/api/docs
- Admin Service: http://localhost:3002/api/docs
- pgAdmin:       http://localhost:5050
- Kafka UI:      http://localhost:8080
