# DEPLOYMENT

## Environment Variables
- `PORT`: Server port (default `3000`)
- `NODE_ENV`: `development` | `production` | `test`
- `SESSION_SECRET`: Secret key for signing auth tokens (auto-generated ephemeral secret in dev if omitted)
- `APP_URL`: Public app URL for CORS
- `DATA_DIR`: Directory for JSON persistence store (default `.medislot-data`)
- `GEMINI_API_KEY`: Optional Gemini API key
- `VITE_API_BASE_URL`: Optional frontend build-time backend origin when frontend and API are hosted separately. Leave empty when the Express server serves both from one origin; do not include `/api`.

## Commands
- Install: `npm install`
- Dev: `npm run dev`
- Build frontend: `npm run build`
- Start prod: `npm run start`
- Typecheck: `npm run lint`
- Test backend: `npm test`
