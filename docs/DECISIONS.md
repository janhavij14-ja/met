# ARCHITECTURE DECISIONS

## DEC-001
- **Decision:** Keep `/api/*` route prefix instead of `/api/v1/*`.
- **Why:** Existing React frontend (`src/lib/api.ts`, `src/pages/*`) calls `/api/*` directly.
- **Alternatives considered:** `/api/v1/*` with frontend rewrite.
- **Impact:** Zero breaking changes to frontend.
- **Date:** 2026-12-04

## DEC-002
- **Decision:** Preserve `.medislot-data/store.json` persistence behind Repository classes.
- **Why:** Zero external database setup required for local dev/evaluation while decoupling business logic from storage.
- **Alternatives considered:** SQLite or PostgreSQL.
- **Impact:** Repositories can be swapped to SQL/ORM later without touching services or controllers.
- **Date:** 2026-12-04

## DEC-003
- **Decision:** Use HMAC-SHA256 signed tokens with server-side revocation set + per-user salted `scrypt` password hashing (with legacy static-salt verification for existing seeded users).
- **Why:** Survives server restarts for valid tokens while supporting logout revocation and secure new user passwords without breaking seeded accounts.
- **Alternatives considered:** In-memory-only random tokens.
- **Impact:** Higher security and session resilience.
- **Date:** 2026-12-04

## DEC-004
- **Decision:** Return `{ success: false, error, message, code, errors? }` on API errors.
- **Why:** Satisfies both `src/lib/api.ts` (reads `json.error` and `json.code`) and standardized error schema (`success`, `message`, `code`, `errors`).
- **Alternatives considered:** Only `message` or only `error`.
- **Impact:** Full frontend compatibility + consistent error format.
- **Date:** 2026-12-04
