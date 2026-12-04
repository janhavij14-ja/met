# SECURITY

- **Authentication:** Bearer HMAC-SHA256 signed tokens with 12-hour TTL (`SESSION_TTL_MS`) and server-side revocation on logout.
- **Password Hashing:** `crypto.scryptSync` with per-user random 16-byte salt (`salt:hash`), plus constant-time `timingSafeEqual` verification (and legacy static-salt verification for pre-seeded users).
- **Authorization:** Role-based middleware `requireAuth(roles)` + object-level ownership checks (e.g., `appt.patientUserId === user.id`, `appt.doctorId === user.doctorId`). Unauthorized attempts are audit-logged.
- **Data Exposure:** `sanitizeUser` strips `passwordHash` before returning any user object. Secrets are never logged or returned.
- **Security Headers:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-XSS-Protection: 0`.
- **Rate Limiting:** In-memory sliding-window rate limiter on `/api/auth/*` endpoints.
- **CORS:** Configurable allowed origin (`APP_URL` / same-origin in dev).
