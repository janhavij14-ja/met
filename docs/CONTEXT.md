# PROJECT CONTEXT

- **Project Name:** MediSlot
- **Purpose:** Smart doctor appointment booking platform for discovering verified doctors, checking clinic-local (IST) availability, booking slots atomically, and managing clinic schedules and provider verifications.
- **Target Users:** Patients, Doctors (clinic providers), Platform Admins.
- **Core Modules:** Auth & Onboarding, Public Doctor Discovery, Patient Appointments (book/cancel/reschedule), Doctor Portal (queue transitions, schedule & slot management), Admin Console (KPIs, doctor verification, specialization taxonomy, user account status), Audit & Notifications.
- **Technology Stack:** Node.js, TypeScript (`tsx`), Express 4, React 19 + Vite 8 (frontend in `src/`).
- **Backend Architecture:** Layered Express architecture (`Route -> Middleware -> Controller -> Service -> Repository -> JSON Store`).
- **Database:** File-backed JSON store (`.medislot-data/store.json`) abstracted behind repositories for future DB swap.
- **Authentication Strategy:** HMAC-SHA256 signed Bearer tokens (`SESSION_SECRET`) with 12-hour sliding TTL and server-side revocation support; `scrypt` password hashing.
- **Authorization Strategy:** Role-based access control (`patient`, `doctor`, `admin`) + object-level ownership checks (patient owns appointment, doctor owns clinic/slots/appointments).
- **Current Implementation Status:** Refactoring monolithic `server.ts` into modular `backend/src/` architecture with validation, centralized error handling, security hardening, and automated tests.
- **Current Development Phase:** Modular Backend Implementation.
- **Important Constraints:** Preserve all `/api/*` endpoints and JSON response/error shapes (`error` key) expected by `src/` frontend; keep `npm run dev` (`tsx server.ts`) working seamlessly with Vite middleware.
