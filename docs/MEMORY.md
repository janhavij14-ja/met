# PROJECT MEMORY

## Current State
- **Backend Status:** Production-ready modular backend implemented and verified.
- **Current Module:** All core modules complete.
- **Implementation Phase:** Complete.

## Completed
- `/docs` AI context system (`CONTEXT.md`, `REQUIREMENTS.md`, `ARCHITECTURE.md`, `API_CONTRACT.md`, `DATABASE.md`, `DECISIONS.md`, `BUSINESS_RULES.md`, `SECURITY.md`, `ERROR_HANDLING.md`, `VALIDATION.md`, `TESTING.md`, `DEPLOYMENT.md`, `CHANGELOG.md`, `TODO.md`, `MEMORY.md`).
- Config, structured logger, JSON store + seed extraction (`backend/src/config/`).
- Crypto/password hashing, HMAC tokens, error classes, ID helpers (`backend/src/utils/`).
- Repositories (`user`, `doctor`, `slot`, `appointment`, `specialization`, `audit`, `notification`).
- Middlewares (auth/RBAC, rate limiter, security headers, CORS, request logger, validator, centralized error handler).
- Services, controllers, and routes for Auth/Patient, Discovery, Appointments, Doctor Portal, and Admin Console.
- Root `server.ts` wired to `createApiApp()` + Vite/static serving.
- Automated integration test suite (`backend/tests/api.test.ts`, 6/6 passing).

## In Progress
- None.

## Important Decisions
- Preserved `/api/*` paths and `{ error }` response field for `src/lib/api.ts` compatibility (`DEC-001`, `DEC-004`).
- Abstracted `.medislot-data/store.json` behind repositories (`DEC-002`).
- Upgraded auth to HMAC-SHA256 signed tokens + per-user salted `scrypt` with legacy seed hash compatibility (`DEC-003`).

## Important Constraints
- `npm run dev` runs `tsx server.ts` with Vite SPA middleware; `npm test` runs `node --import tsx --test backend/tests/*.test.ts`.

## Known Issues
- None.

## Next Actions
- Ready for production deployment or DB driver swap in `backend/src/repositories/` if moving from JSON store to PostgreSQL/MongoDB.

## Important Files
- `server.ts`: Entry point mounting `createApiApp()` + Vite/static.
- `backend/src/app.ts`: Express API composition root.
- `backend/tests/api.test.ts`: End-to-end API test suite.
