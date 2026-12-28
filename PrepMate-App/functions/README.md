# PrepMate AI functions

The Cloud Functions backend uses Firebase Auth callable functions and the user's Realtime Database records. Resume content is extracted on the server with `pdf-parse` or `mammoth`; emails, phone numbers, LinkedIn profile URLs, and common street addresses are removed before Gemini receives the CV text. Interview questions and evaluation criteria are stored under the server-only `interviews/{uid}` path. Realtime Database rules do not grant client access to that path.

## Configuration

Set model names, limits, and `GEMINI_API_KEY` in `functions/.env` (copy from `.env.example`). The Functions backend calls Gemini's `generateContent` REST endpoint through Axios. CV analysis uses `GEMINI_CV_MODEL=gemini-3.8-flash`. Other text generation uses `GEMINI_MODEL=gemini-3.5-flash-lite`; transcription uses `GEMINI_TRANSCRIBE_MODEL=gemini-transcribe-1`, and the optional Groq model is `GROQ_MODEL=openai/gpt-oss-120b`.

Set `AI_DATA_PROCESSING_MODE=enabled` to allow the app's consented AI requests, or `disabled` to block them. PrepMate sends resumes, job descriptions, interview answers, and (with separate consent) audio to Google. Review Google's current Gemini API data terms before sending real user information: data from unpaid services may be used to improve products and reviewed by humans, and Google advises against submitting personal information to unpaid services. Usage beyond any available free quota can incur charges. The user consent screen does not replace your responsibility to choose a provider plan whose terms fit your use.

The key is read only by the Functions server from `process.env.GEMINI_API_KEY`. Firebase's dotenv support loads `functions/.env` into the deployed Function runtime; `.env` is ignored by Git in this project. This avoids Secret Manager setup, but Google recommends Secret Manager for sensitive values, so do not commit or share `.env`. Never put the key in Expo `EXPO_PUBLIC_*` variables or any mobile app source. After changing `.env`, redeploy Functions for the deployed runtime to receive the updated value.

`GROQ_API_KEY` is only used when a callable explicitly receives `allowGroq: true`. It is disabled by default in PrepMate. GPT-OSS 120B can incur Groq charges; never enable fallback without a separate consent flow.

The previously used Gemini key was exposed during implementation. Revoke it in Google AI Studio and use a fresh key in the ignored `functions/.env` file.

## Deploy and run

```sh
npx firebase-tools emulators:start --only functions,database
npx firebase-tools deploy --only functions
```

## Callable functions

- `analyzePreparation`: analyzes a CV and job description together, returning resume facts, a job summary, a weighted match estimate, recommendations, and a study roadmap.
- `analyzeResume`: analyzes a newly uploaded CV immediately, saves structured facts, and removes the uploaded base64 file after successful extraction.
- `generateInterview`: creates one complete question set and stores hidden evaluation criteria server-side.
- `evaluateInterview`: stores submitted answers, evaluates them together, and saves the report.
- `transcribeInterviewAudio`: transcribes an answer only when the callable includes explicit consent. Raw audio is not stored in Realtime Database.
- `getInterview`: returns the signed-in user's public questions, saved answers, and report.
- `deleteInterviewHistory`: deletes the signed-in user's interview sessions and report history.

CV analysis uses one Gemini generation call after upload. When the user adds a job description, one further call extracts the job requirements and compares them with the saved CV analysis, without sending the original CV again. Normal text interview practice then uses two calls: one for all questions and one for final evaluation. Voice recording uses Gemini Transcribe 1 per recorded answer on native platforms; browsers with Web Speech recognition use local browser transcription. Usage counters enforce configurable per-user daily and per-minute limits.
