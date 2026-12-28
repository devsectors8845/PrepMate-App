# PrepMate local AI backend

This is a local Node.js/Express API. The mobile app sends Firebase ID tokens to this server. Express verifies each token with Firebase Admin before it reads the signed-in user's records. Firebase Auth and Realtime Database remain in use; only AI requests move from callable Functions to this API. The Gemini key stays in `backend/.env` and is never included in the Expo bundle.

## Setup

Use Node.js 22 or newer. In PowerShell, from the project root:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item C:/path/to/your/firebase-service-account.json backend/service-account.json
npm install --prefix backend
```

Edit `backend/.env` and replace `GEMINI_API_KEY` with a fresh Google AI Studio key. Keep `FIREBASE_SERVICE_ACCOUNT_PATH=./service-account.json`. The service account JSON comes from the existing Firebase project's Project settings → Service accounts → Generate new private key. It does not require Cloud Functions or a Blaze plan. Keep both files local and private; `.gitignore` excludes them. Never paste the service account JSON or Gemini key into chat or source code.

Firebase Admin uses this credential to verify Firebase ID tokens and access Realtime Database. Configure the service account in the same Firebase project as `firebaseConfig.js`. If the key previously used in this project was exposed, revoke it and use a fresh one.

The model ID `gemini-3.5-flash-lite` is verified against the current Gemini model catalog. The database-backed quota tracker caps all users sharing this local backend at 500 Gemini generation requests per day (`AI_MAX_GLOBAL_REQUESTS_PER_DAY`) and each user at 500 per day. It counts only uncached generation calls. A separate 15-request-per-minute Express limit protects each authenticated user. Provider retries can still consume requests when Gemini processes a request but the response fails.

## Start the backend

```powershell
npm run dev --prefix backend
```

It listens on `0.0.0.0:5000`. Check `http://localhost:5000/health` in a browser or with `Invoke-RestMethod`.

## Configure the Expo app

Copy the root `.env.example` to `.env.local` and set `EXPO_PUBLIC_API_BASE_URL` for the device running the app:

| Target | API base URL |
| --- | --- |
| Android emulator | `http://10.0.2.2:5000/api` |
| iOS simulator, web, or same computer | `http://localhost:5000/api` |
| Physical Android/iPhone | `http://<computer-LAN-IPv4>:5000/api` |

For a physical device, both devices must be on the same network and Windows Firewall must allow Node.js on private networks. The base URL is public app configuration, not a secret. Expo inlines `EXPO_PUBLIC_*` values into the app bundle, so do not place the Gemini key there.

## API

- `POST /api/cv/analyze` — analyze a saved PDF/DOCX CV.
- `POST /api/job/analyze` and `POST /api/match` — extract job requirements and compare them against saved CV analysis in one Gemini request.
- `POST /api/interview/generate` — generate all questions for the configured interview in one request.
- `POST /api/interview/evaluate` — evaluate all submitted answers and create the final report in one request.
- `POST /api/voice/transcribe` — optional, consent-gated Gemini Transcribe request.
- `GET /api/interview/:sessionId`, `GET /api/report/:sessionId`, `GET /api/interview/history`, `DELETE /api/interview/history`, and `GET /api/usage`.

All `/api` routes require `Authorization: Bearer <Firebase ID token>`. The server validates ownership using the verified UID and stores interview criteria under a server-only RTDB path.

## Start the frontend

In a second PowerShell window, from the project root:

```powershell
npm start -- --clear
```

The Firebase callable Functions code is no longer used by the mobile AI service. The `functions` directory is retained temporarily as legacy source until the local backend is tested with your Firebase service account and Gemini key.
