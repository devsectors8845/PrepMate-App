# PrepMate backend

This is the Express API used by the Expo app. It verifies Firebase ID tokens, reads and writes the signed-in user's Firebase data, and calls Gemini using a server-only API key. The same Express app runs locally with `node src/server.js` and on Vercel as one Node.js function.

## Environment variables

Required in Vercel Production (and Preview if you test preview deployments):

- `GEMINI_API_KEY` — Gemini API key.
- `FIREBASE_SERVICE_ACCOUNT_BASE64` — base64-encoded Firebase Admin service account JSON for this project.
- `FIREBASE_PROJECT_ID` — Firebase project ID (`prepmate-app-f78c2` for this app).
- `FIREBASE_DATABASE_URL` — Firebase Realtime Database URL (`https://prepmate-app-f78c2-default-rtdb.firebaseio.com` for this app).

Optional settings: `GEMINI_MODEL`, `GEMINI_CV_MODEL`, `GEMINI_TRANSCRIBE_MODEL`, `AI_DATA_PROCESSING_MODE`, `AI_MAX_GLOBAL_REQUESTS_PER_DAY`, `AI_MAX_REQUESTS_PER_USER_PER_DAY`, `AI_MAX_REQUESTS_PER_USER_PER_MINUTE`, and `CORS_ORIGIN`. Defaults are in `.env.example`. Set `CORS_ORIGIN` only when you need to restrict browser clients; the mobile app sends requests directly.

For local setup, copy `.env.example` to `.env` and fill in the secret values. To encode the service account file locally in PowerShell, run this command and paste the result directly into the secret variable field in Vercel:

```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\path\to\firebase-service-account.json"))
```

Do not commit `.env` or the service account JSON. Never place server keys in `EXPO_PUBLIC_*` variables.

## Deploy to Vercel

1. Import the repository into Vercel and set **Root Directory** to `backend`.
2. Leave the framework preset as Express/Other with no build or output directory override. Vercel detects `src/server.js`; `vercel.json` sets the function duration to 300 seconds.
3. Add the required environment variables above in Vercel Project Settings → Environment Variables. Add optional settings as needed. Redeploy after saving variables.
4. Copy the deployed origin (for example, `https://your-project.vercel.app`) and set `EXPO_PUBLIC_API_BASE_URL` to `<origin>/api` in `.env.local` and in both `preview` and `production` profiles in the repository's `eas.json`. Replace the `YOUR-VERCEL-PROJECT` placeholder before building the app.
5. Verify `GET https://your-project.vercel.app/health` returns `{ "ok": true, ... }`.
6. Verify `GET https://your-project.vercel.app/api/usage` without an Authorization header returns HTTP 401 with `error.code` equal to `unauthenticated`. Then sign in in the app and try a normal AI request to verify Firebase auth and Gemini access end to end.

The Vercel request body limit is 4.5 MB. Express accepts at most 4 MB of JSON, and the inline voice endpoint accepts up to 4,000,000 base64 characters (up to 3 MB decoded audio). CV and job files are uploaded directly to Firebase by the app and are not sent through the Vercel function. The existing CV analysis logic retains its 7 MB file check. The per-user minute limit is stored transactionally in Realtime Database, so it is shared across function instances. Daily AI quotas are also stored in Realtime Database.

## Run locally

Use Node.js 24 or newer locally. Vercel is pinned to Node.js 24.x because its Node.js 26 runtime currently fails while loading the backend's Firebase Auth dependency chain.

```powershell
npm install
npm run dev
```

The API listens on `http://localhost:5000`. Check `http://localhost:5000/health`. For Android emulator, use `http://10.0.2.2:5000/api` as the app's API base URL; for a physical device use this computer's LAN IPv4 address. The mobile app's API base URL is public configuration and is safe to include in the Expo app.

## API routes

All `/api` routes require `Authorization: Bearer <Firebase ID token>`. Existing route paths and response formats are preserved.

- `POST /api/cv/analyze` and `/api/resume/analyze`
- `POST /api/job/analyze`, `/api/match`, and `/api/resume/match`
- `POST /api/interview/generate`
- `POST /api/interview/evaluate`
- `POST /api/voice/transcribe`
- `GET /api/interview/:sessionId`, `/api/report/:sessionId`, `/api/interview/history`, and `/api/usage`
- `DELETE /api/interview/history`

Run backend checks with `npm test` and `npm run lint` from this directory.
