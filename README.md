# MediSlot

Smart doctor appointment booking platform for discovering verified doctors, checking clinic-local (IST) availability, booking slots atomically, and managing clinic schedules and verifications.

## Tech Stack
- **Frontend:** React 19, Vite 8, Tailwind CSS 4 (`src/`)
- **Backend:** Node.js, TypeScript (`tsx`), Express 4 (`backend/src/`, `server.ts`)
- **Persistence:** JSON store (`.medislot-data/store.json`) behind repository interfaces

## Requirements
- Node.js 20+

## Installation & Setup
1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and configure `SESSION_SECRET` (required in production) and optional `APP_URL`, `PORT`, `GEMINI_API_KEY`.

## Running Locally
- Development (Express API + Vite SPA):
  ```bash
  npm run dev
  ```
- Typecheck:
  ```bash
  npm run lint
  ```
- Backend Integration Tests:
  ```bash
  npm test
  ```
- Production Build & Start:
  ```bash
  npm run build
  npm run start
  ```

## Project Structure
- `server.ts` — Root server entry point (API + Vite/static)
- `backend/src/` — Modular backend (`config/`, `models/`, `repositories/`, `middlewares/`, `validators/`, `services/`, `controllers/`, `routes/`, `utils/`, `app.ts`)
- `backend/tests/` — API integration tests
- `docs/` — AI context & architecture documentation (`CONTEXT.md`, `API_CONTRACT.md`, `DATABASE.md`, `MEMORY.md`, etc.)
- `src/` — React frontend
