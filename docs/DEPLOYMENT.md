# DEPLOYMENT

## Environment Variables
- `PORT`: Server port (default `3000`)
- `NODE_ENV`: `development` | `production` | `test`
- `SESSION_SECRET`: Secret key for signing auth tokens (auto-generated ephemeral secret in dev if omitted)
- `APP_URL`: Public app URL for CORS
- `DATA_DIR`: Directory for JSON persistence store (default `.medislot-data`)
- `GEMINI_API_KEY`: Optional Gemini API key

## Commands
- Install: `npm install`
- Dev: `npm run dev`
- Build frontend: `npm run build`
- Start prod: `npm run start`
- Typecheck: `npm run lint`
- Test backend: `npm test`
