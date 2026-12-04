# BACKEND REQUIREMENTS

| ID | Description | Source | Priority | Backend Impact | Status |
|---|---|---|---|---|---|
| REQ-001 | Patient, Doctor, Admin authentication (login, demo login, logout, me) | Frontend + `server.ts` | High | Auth routes, token service, RBAC middleware | In Progress |
| REQ-002 | Patient registration and profile update (`name`, `phone`) | Frontend + `server.ts` | High | `register-patient`, `patient/profile`, User repo | In Progress |
| REQ-003 | Doctor onboarding registration with `pending_review` status | Frontend + `server.ts` | High | `register-doctor`, Doctor repo, default slot generation | In Progress |
| REQ-004 | Public specializations list & approved doctor discovery with filters/sort | Frontend + `server.ts` | High | `GET /api/specializations`, `GET /api/doctors`, `GET /api/doctors/:id` | In Progress |
| REQ-005 | Atomic slot booking with idempotency key & confirmation model (`instant`/`approval`) | Frontend + `server.ts` | High | `POST /api/appointments`, Slot + Appointment repos | In Progress |
| REQ-006 | Patient/Doctor/Admin appointment cancellation with atomic slot release | Frontend + `server.ts` | High | `POST /api/appointments/:id/cancel` | In Progress |
| REQ-007 | Appointment rescheduling (lock new slot first, release old slot) | Frontend + `server.ts` | High | `POST /api/appointments/:id/reschedule` | In Progress |
| REQ-008 | Doctor portal queue, status transitions (`accept`, `reject`, `complete`, `cancel`), schedule & slot management | Frontend + `server.ts` | High | `/api/doctor/*` endpoints | In Progress |
| REQ-009 | Admin overview KPIs, doctor verification review, specialization CRUD, user suspension | Frontend + `server.ts` | High | `/api/admin/*` endpoints | In Progress |
| REQ-010 | Audit logging & email notification queue records | `server.ts` + `src/types.ts` | Medium | Audit & Notification repos | In Progress |
