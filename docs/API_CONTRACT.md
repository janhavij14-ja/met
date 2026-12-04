# API CONTRACT

All endpoints are mounted under `/api` to match `src/lib/api.ts` and `src/pages/*`.

## Health
- `GET /api/health` — Public — Returns `{ status: "ok", timeZone: "Asia/Kolkata" }`

## Auth (`/api/auth`)
- `POST /api/auth/login` — Public — `{ identifier, password, roleHint? }` → `200 { token, user, doctor }`
- `POST /api/auth/demo` — Public — `{ role }` → `200 { token, user, doctor }`
- `POST /api/auth/register-patient` — Public — `{ name, email, phone, password }` → `201 { token, user, doctor: null }`
- `POST /api/auth/register-doctor` — Public — `{ name, email, phone, password, specialization, qualifications, experienceYears, registrationNo, clinicName, clinicAddress?, locality?, consultationFee, confirmationModel?, verificationEvidence?, clinicalFocus? }` → `201 { token, user, doctor }`
- `POST /api/auth/logout` — Optional Auth — Revokes token → `200 { ok: true }`
- `GET /api/auth/me` — Auth required → `200 { user, doctor }`

## Patient (`/api/patient`)
- `PATCH /api/patient/profile` — Auth (`patient`) — `{ name, phone }` → `200 { user }`

## Public Discovery
- `GET /api/specializations` — Public → `200 { specializations }`
- `GET /api/doctors` — Public — Query: `q, spec, location, date, feeRange, sort` → `200 { doctors }`
- `GET /api/doctors/:id` — Public → `200 { doctor }` (or `404` if not `approved`)

## Appointments (`/api/appointments`)
- `GET /api/appointments/mine` — Auth (`patient`, `doctor`, `admin`) → `200 { appointments }`
- `POST /api/appointments` — Auth (`patient`, `doctor`, `admin`) — `{ doctorId, slotId, attendeeName, patientPhone, visitReason?, idempotencyKey? }` → `201 { appointment }` (or `200 { appointment, idempotentHit: true }`)
- `POST /api/appointments/:id/cancel` — Auth (`patient`, `doctor`, `admin`) — `{ reason? }` → `200 { appointment }`
- `POST /api/appointments/:id/reschedule` — Auth (`patient`, `admin`) — `{ newSlotId }` → `200 { appointment }`

## Doctor Portal (`/api/doctor`)
- `GET /api/doctor/portal` — Auth (`doctor`) → `200 { doctor, appointments, slots, closedDates }`
- `POST /api/doctor/appointments/:id/transition` — Auth (`doctor`) — `{ action: 'accept'|'reject'|'complete'|'cancel', reason? }` → `200 { appointment }`
- `PUT /api/doctor/schedule` — Auth (`doctor`) — `{ slotDurationMinutes?, workingRules?, confirmationModel? }` → `200 { doctor }`
- `POST /api/doctor/slots/toggle-block` — Auth (`doctor`) — `{ slotId }` → `200 { slot }`
- `POST /api/doctor/slots/add` — Auth (`doctor`) — `{ dateKey, timeLabel, sessionLabel? }` → `201 { slot }`
- `POST /api/doctor/slots/close-date` — Auth (`doctor`) — `{ dateKey }` → `200 { blockedCount, flaggedCount, closedDates }`

## Admin Console (`/api/admin`)
- `GET /api/admin/overview` — Auth (`admin`) → `200 { kpis, doctors, specializations, appointments, patients, notifications, auditLogs }`
- `POST /api/admin/doctors/:id/review` — Auth (`admin`) — `{ decision, reason? }` → `200 { doctor }`
- `POST /api/admin/specializations` — Auth (`admin`) — `{ name }` → `201 { specialization }`
- `PATCH /api/admin/specializations/:id` — Auth (`admin`) — `{ active?, name? }` → `200 { specialization }`
- `POST /api/admin/users/:id/status` — Auth (`admin`) — `{ accountStatus, reason? }` → `200 { user }`
