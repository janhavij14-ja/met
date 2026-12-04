# ARCHITECTURE

## High-Level Flow
```text
React/Vite Frontend (src/)
   ↓  (/api/* JSON over HTTP)
Express App (backend/src/app.ts)
   ↓
Global Middlewares (Security Headers, CORS, JSON Parser, Request Logger, Optional Auth)
   ↓
Routes (backend/src/routes/*.routes.ts)
   ↓
Route Middlewares (Rate Limiter, requireAuth(roles), validateRequest)
   ↓
Controllers (backend/src/controllers/*.controller.ts)
   ↓
Services (backend/src/services/*.service.ts)
   ↓
Repositories (backend/src/repositories/*.repository.ts)
   ↓
JSON Store Persistence (.medislot-data/store.json)
```

## Runtime Modes
- **Development (`npm run dev`):** Root `server.ts` mounts Express `/api/*` app + Vite middleware in SPA mode.
- **Production (`npm run start`):** Root `server.ts` mounts Express `/api/*` app + serves `dist/` static files.
- **Testing:** `backend/src/app.ts` exports `createApiApp()` for isolated HTTP integration tests without Vite.
