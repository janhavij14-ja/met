# CHANGELOG

## [2026-12-04]
- **Added:** `/docs` AI context system and modular `backend/src/` architecture (config, models, repositories, middlewares, validators, services, controllers, routes, tests).
- **Changed:** Extracted monolithic `server.ts` logic into layered backend modules with centralized error handling, input validation, rate limiting, security headers, and HMAC-signed tokens.
