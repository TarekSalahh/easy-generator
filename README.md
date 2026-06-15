# Easy Generator — Authentication Module

A production-ready full-stack authentication module built with **NestJS** (backend) and **React** (frontend).

## Architecture

```
easy-generator/
├── backend/     NestJS REST API  →  http://localhost:3000
├── frontend/    React SPA        →  http://localhost:5173
└── .github/     CI/CD workflows
```

## Tech Stack

| Layer | Technology |
|---|---|
| Backend | NestJS, Mongoose, Passport JWT |
| Frontend | React 18, Vite, React Hook Form + Zod |
| Database | MongoDB |
| Auth | JWT (Bearer token) |
| Styling | Tailwind CSS |
| CI | GitHub Actions |

## Prerequisites

- Node.js ≥ 20
- MongoDB (local or Atlas)

---

## Quick Start

### 1. Clone & install

```bash
git clone <repo-url>
cd easy-generator

# Install both workspaces
cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure environment

**Backend:**
```bash
cd backend
cp .env.example .env
# Edit .env — set MONGODB_URI and a strong JWT_SECRET (≥ 32 chars)
```

**Frontend:**
```bash
cd frontend
cp .env.example .env
# VITE_API_BASE_URL defaults to http://localhost:3000
```

### 3. Start MongoDB

```bash
# Local Docker
docker run -d -p 27017:27017 --name mongo mongo:7

# Or use MongoDB Atlas — paste the connection string into backend/.env
```

### 4. Run the application

Open two terminals:

```bash
# Terminal 1 — API
cd backend
npm run start:dev
# → http://localhost:3000
# → Swagger UI: http://localhost:3000/api/docs

# Terminal 2 — Frontend
cd frontend
npm run dev
# → http://localhost:5173
```

---

## API Reference

Base URL: `http://localhost:3000/api`

All responses are wrapped:
```json
{ "data": <payload>, "timestamp": "..." }
```

Errors follow:
```json
{ "statusCode": 400, "message": ["..."], "error": "Bad Request", "timestamp": "...", "path": "..." }
```

### Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/sign-up` | — | Register new user |
| POST | `/auth/sign-in` | — | Authenticate, receive JWT |
| GET  | `/auth/profile` | Bearer JWT | Get current user (protected) |

Interactive docs available at `/api/docs` (development only).

### Sign Up

```bash
curl -X POST http://localhost:3000/api/auth/sign-up \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","name":"Jane Doe","password":"P@ssw0rd!"}'
```

### Sign In

```bash
curl -X POST http://localhost:3000/api/auth/sign-in \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"P@ssw0rd!"}'
```

### Get Profile (protected)

```bash
curl http://localhost:3000/api/auth/profile \
  -H "Authorization: Bearer <access_token>"
```

---

## Validation Rules

| Field | Rules |
|---|---|
| Email | Valid RFC 5322 format |
| Name | Min 3 characters |
| Password | Min 8 chars · ≥1 letter · ≥1 number · ≥1 special character |

---

## Running Tests

```bash
# Backend unit tests
cd backend && npm test

# Backend e2e tests (requires MongoDB)
cd backend && npm run test:e2e

# Backend with coverage
cd backend && npm run test:cov

# Frontend type check
cd frontend && npm run type-check
```

---

## Security Notes

- Passwords hashed with bcrypt (12 rounds)
- Constant-time comparison on sign-in to mitigate timing attacks
- Helmet sets security headers on every response
- Rate limiting: 5 sign-up attempts / min, 10 sign-in attempts / min per IP
- `whitelist: true` on the global ValidationPipe strips unknown properties
- JWT secret validated at startup — app will not start without a ≥32-char secret

> **Production hardening (beyond this scope):** replace localStorage JWT storage with httpOnly refresh-token cookies + short-lived in-memory access tokens, add HTTPS enforcement, and configure a secrets manager.

---

## Environment Variables

### Backend

| Variable | Required | Default | Description |
|---|---|---|---|
| `NODE_ENV` | — | `development` | `development` · `production` · `test` |
| `PORT` | — | `3000` | HTTP port |
| `MONGODB_URI` | ✓ | — | MongoDB connection string |
| `JWT_SECRET` | ✓ | — | HMAC secret, min 32 chars |
| `JWT_EXPIRES_IN` | — | `3600s` | Token lifetime |
| `CORS_ORIGIN` | — | `http://localhost:5173` | Allowed frontend origin |

### Frontend

| Variable | Default | Description |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:3000` | Backend base URL |
