# InterviewPilot — Project Understanding and 4-Day Delivery Plan

**Source reviewed:** `InterviewPilot_Product_Requirements_Document.docx` (v1.0, 19 Dec 2026) and `InterviewPilot App Flow Showcase.png`  
**Repository reviewed:** Expo / React Native starter at `D:\PrepMate-App\PrepMate-App`  
**Purpose:** Planning only. This document records understanding, delivery priorities, assumptions, risks and a complete test-case inventory. No implementation or execution is included.

## 1. Executive understanding

InterviewPilot is a mobile-first AI interview preparation and career coaching product for job seekers. Its core value loop is: capture career context → choose a target role → practice a realistic interview → receive explainable feedback → improve and practice again. It is intended for iOS and Android using React Native with Expo. English is the proposed launch language, with early markets including the USA, UK, UAE and Pakistan.

The product must coach people to explain their real skills. It must not invent experience, make hiring predictions, promise employment, infer personality or penalize accent. Text practice must remain a first-class alternative to voice.

The showcase is a visual flow reference for the premium dark navy/violet direction and the screen sequence. The PRD is the requirements source of truth. The reference shows onboarding, authentication, profile, CV/job context, analysis, interview preparation and live interview, feedback, progress, premium, settings and support. It is illustrative; detailed behavior and release priority come from the PRD.

## 2. Product scope from the PRD

### Release 1.0 priorities

- **P0 Identity:** email/password, Google, Apple on iOS where required, verification and secure sessions.
- **P0 Career profile:** target role, experience, industry, skills and preferred interview language; partial/skippable setup.
- **P0 CV:** PDF upload, parse, preview, delete/replace and informed consent.
- **P0 Job context:** manually entered job description and role metadata.
- **P0 Interview:** text and voice, with technical, behavioral, HR and situational session types.
- **P0 AI feedback:** structured question-level feedback and a final report.
- **P0 Billing:** free limits, subscription entitlement, purchase restoration and entitlement synchronization.
- **P0 Privacy/support:** privacy controls, account deletion, export request and help.
- **P1 Matching/progress:** skill overlap and gaps, session history, score dimensions and trends.

The PRD proposes a five-tab signed-in shell: Home, Practice, Analytics, Resume and Profile. Hide tabs in immersive session flows; warn before leaving an active session. Reports and data must be owner-scoped.

### Deferred candidates

AI avatar, coding/whiteboard environment, licensed company question packs, Arabic/Urdu UI or speech pending quality validation, web dashboard, coach marketplace and team plans are listed as 1.1+ candidates.

### Functional journey

1. Splash restores saved theme/configuration and validates session, then routes according to auth and profile state.
2. Welcome and short skippable onboarding explain role-specific practice, text/voice and feedback.
3. Sign up/login and recovery establish a secure session; profile setup captures minimum context.
4. User can add a PDF CV and job description; show progress, parsing state, errors, and deletion controls.
5. Interview setup selects role/context, type, difficulty, duration and text/voice mode, then checks limits/entitlement.
6. Interview asks structured questions, associates each answer to the correct question, supports skip where configured, pause/resume and recoverable interruption.
7. Completion is server-confirmed; report generation can continue asynchronously and must not claim fabricated progress.
8. Results explain rubric, dimensions, strengths, improvement points and evidence; answer-level coaching must not invent facts.
9. Progress shows only personal history and comparable rubric versions. Practice-again starts a new session with carried context.
10. Paywall uses localized store pricing, clear renewal terms, verified purchases and restore. Settings/support expose privacy and account lifecycle actions.

## 3. Screen inventory

PRD specifies 25 screens (dark/light variants and states required where applicable):

1. Splash; 2. Welcome; 3. Onboarding introduction; 4. Sign-up; 5. Login; 6. Career profile setup; 7. Home dashboard; 8. Career profile; 9. Resume management; 10. Job description entry; 11. CV analysis; 12. Job match analysis; 13. Interview setup; 14. Interview preparation/device check; 15. Live AI interview (voice); 16. Live AI interview (text); 17. Interview pause/interruption; 18. Interview completion; 19. Results overview; 20. Detailed answer feedback; 21. Answer improvement/coaching; 22. Progress analytics; 23. Premium subscription/paywall; 24. Profile/settings; 25. Account/privacy/support.

**Note:** PRD sections and showcase numbering differ. Resolve the screen-ID mapping before implementation. The showcase appears to include an additional career profile/resume sequence and labels 25 screens, while PRD section lists 25 screens with a distinct interview pause flow. This is a planning discrepancy, not a requirement to silently reconcile.

## 4. AI and technical requirements
### Grok API and low-credit prompt plan

- Route Grok requests through the backend; store the xAI key only in server-side secret storage. Never ship the key in the Expo bundle or call xAI directly from the client.
- Use short, versioned instructions for question generation, answer evaluation and coaching. Keep stable instructions reusable and send only the minimal changing context for each request.
- Send only relevant role/profile fields, job-description excerpts and the current question/answer. Avoid full CVs, full job descriptions, repeated rubric text, long chat history and unrelated answers. Trim context deterministically without changing user facts.
- Bound question count, answer length, feedback bullets and output tokens. Request concise structured fields, validate output, and cap retries for transient or invalid responses.
- Save generated questions/reports server-side and reuse existing results. Do not call the model again just to redraw a screen. Batch evaluation only when quality and output limits remain acceptable.
- Track input/output tokens, model, feature, latency and cost per request. Set per-session/user limits, rate limits and alert thresholds. Keep raw CV, answers and audio out of usage logs.
- Benchmark lower-cost Grok models against a reviewed feedback test set. Choose the lowest-cost model meeting agreed accuracy and safety criteria. Verify current model names and pricing rather than hardcoding assumptions.
- Use prompt caching only when supported by the selected API/model and when measured usage shows savings; do not depend on caching for correctness.
- Reduce cost through concise prompts and bounded outputs without removing evidence checks, fairness instructions, privacy controls or safety requirements.

- AI services use the xAI Grok API behind a backend boundary; the mobile client must never contain the xAI API key. Confirm current xAI endpoint, model availability, pricing, output/schema support and data-storage behavior from official docs during implementation because these can change. Version prompts/rubrics and validate structured outputs.
- Interview questions are grounded in supplied role/profile/job context. Support adaptive follow-ups and session state; preserve question/answer ordering and idempotent finalization.
- Evaluate relevance, technical accuracy, communication, structure and completeness as appropriate to interview type. Explain scores with evidence, confidence/insufficient-evidence states and clear practice-only disclaimer. Do not imply probability of hiring.
- Coaching suggestions use only user-provided facts, label example text as a draft and use placeholders where facts are missing.
- Voice must explain microphone/audio processing, obtain required consent, show permission/connection states, support transcript and text fallback, and recover after interruption. Audio retention is not default per current assumption.
- PRD recommends a backend stack including NestJS, PostgreSQL, private object storage, AI/speech provider abstraction, RevenueCat/store billing, queues and observability. This is a recommendation, not confirmed existing infrastructure.
- Data objects include users, career profiles, resumes/analysis, job descriptions/matches, interview sessions/questions/answers/evaluations/reports, entitlements/transactions/credit ledger, consent/preferences and support/privacy requests. Enforce ownership and retention/deletion rules.
- Security includes TLS, encryption at rest, secure token storage/rotation, signed expiring file URLs, validation/scanning, rate limiting, least privilege, audit logs, redacted logs and no sensitive content in analytics.
- UX baseline: mobile-first, dark navy/violet signature plus accessible light theme, touch sizes, scalable text, screen reader labels, reduced motion and non-color-only meaning.

## 5. Current repository baseline

The repository is an Expo SDK 58 / React Native 0.88 project with Expo Router. Firebase Authentication is the selected service for the login task. Firebase project configuration, enabled providers, and backend token verification still need confirmation. Existing route files are `src/app/index.tsx`, `src/app/welcome.tsx`, and `src/app/_layout.tsx`; UI is currently a small splash/welcome experience. `src/screens` contains SplashScreen and HomeScreen, with an initialization hook and a minimal service file. There are no visible implementation files for the PRD’s auth, interview, report, billing, upload or privacy breadth. No `ios/` or `android/` directories are present, consistent with generated native projects.

The project uses npm (`package-lock.json`, no `bun.lock`). Expo SDK 58 and current dependency versions must be checked against matching Expo docs before writing code that uses Expo/React Native APIs. Current PRD architecture providers/back end are not evidenced in the repo and must be confirmed.

## 6. Four-day plan (time-boxed MVP)

**Reality check:** PRD’s own roadmap estimates 16 weeks for a focused team and assumes product, design, mobile, backend, AI, QA and platform roles. Four days cannot credibly deliver the full production PRD, secure backend, real AI/voice, billing, privacy compliance and store readiness from this starter. Treat four days as a demonstrable MVP/prototype unless a working backend, providers, approved designs and multiple engineers already exist. Agree scope and acceptance with the owner on Day 1.

### Day 1 — Scope lock, Firebase auth and mobile foundation

- Confirm target demo/release definition, supported devices, Firebase project/configuration, enabled sign-in providers, backend token verification, owner decisions and what can be mocked.
- Map PRD screen IDs to the showcase; define routes and minimal journey.
- Review SDK 58 versioned docs before Expo API changes; inspect current route structure and package health.
- Establish app shell, navigation, shared controls and loading/empty/error patterns. Implement both dark and light themes from the PRD tokens, with a persisted user theme preference and consistent component styling. Wire Firebase Authentication if project configuration and provider setup are available; otherwise document the blocker.
- Implement first-run/onboarding and a minimal profile setup path only after scope agreement.
- Exit: approved cut list, journey map, working navigable shell, unresolved dependencies logged.

### Day 2 — Career context and interview setup

- Build profile, job-description entry and resume-management UI with validation and clear processing/error states.
- Connect backend if it exists; otherwise use explicitly labeled local fixtures for demo-only paths.
- Build interview configuration for type, role, duration, difficulty and text/voice selection; enforce client UX limits while server remains authoritative.
- Exit: a user can save/select practice context and reach a configured session; data behavior is documented.

### Day 3 — Practice, completion and feedback loop

- Build text interview first as the resilient baseline; add voice only if an already available and tested provider supports it within schedule.
- Implement active/paused/recovery/completion states and answer-to-question association.
- Build results and detailed feedback with rubric explanation, evidence, confidence/empty states and truthful AI disclaimer. Use clearly labeled fixtures if services are unavailable.
- Exit: one end-to-end practice run from setup through report, with interruption/error paths demonstrated.

### Day 4 — Essential account edges, quality pass and handoff

- Integrate auth, billing, analytics, file parsing, real AI, or voice only where existing services and credentials are ready; otherwise leave honest demo limitations and capture follow-up work.
- Add profile/settings, privacy/support and purchase restore entry points if MVP scope requires them; no fake purchase confirmation.
- Check the end-to-end test cases below on available iOS/Android targets, resolve release-blocking issues, prepare demo/release notes and known-limitations list.
- Exit: chosen MVP journey meets agreed acceptance, P0 failures are recorded, no claims of production security/compliance for mock services.

### Suggested four-day MVP cut line

**Must demonstrate:** welcome/onboarding → profile/role context → interview setup → text practice → completion/report feedback → practice again. Include safe auth routing if auth is already available. Both dark and light themes are included, with a user-accessible theme setting and persistence across launches.  
**Only with ready infrastructure:** real CV parsing, job matching, voice, subscriptions, exports/deletion service and analytics. Firebase email/password and any configured Google/Apple providers are in scope for login; confirm provider setup and platform requirements.  
**Mock-only option:** use non-sensitive fixture data, visually indicate demo data internally, and never represent mock billing/AI outputs as verified production behavior.  
**Defer:** production voice reliability, provider benchmarking, robust backend architecture, store release, full privacy/legal review, broad device matrix and all 25 fully polished screen states.

## 7. Decisions and assumptions to resolve

1. Is the four-day outcome a clickable prototype, class/demo MVP, beta, or store-ready product? Firebase Authentication is chosen for login; confirm whether this covers email/password only or also Google and Apple sign-in.
2. Who is available (mobile/backend/AI/design/QA), and are Firebase project credentials/configuration, enabled sign-in methods, APIs, environments and designs already prepared?
3. Which exact P0 journeys must work with real services? Who approves a cut to the stated PRD scope?
4. Firebase Authentication is selected for login. Which Firebase project, sign-in methods, platform setup, and backend ID-token verification are ready? Grok is selected for text AI. Which backend, speech, storage and billing services are ready?
5. What minimum iOS/Android versions and test devices are required?
6. Approve interview types, duration limits, free allowance and plan policy; PRD values are proposed, not finalized.
7. Approve rubric weights and expert review, privacy retention for CV/transcript/audio, consent copy, export/deletion SLA and markets’ legal review.
8. Resolve PRD vs showcase screen numbering and confirm final theme token details and any per-platform appearance behavior. Both dark and light modes are in the four-day MVP scope.
9. Decide whether CV is truly P0 for this delivery; PDF parsing is a substantial backend dependency.
10. Confirm handling of offline mode, interrupted sessions and report generation if AI/API is unavailable.

## 8. Risks and dependencies

- Scope/time mismatch: full PRD is far larger than four days; mitigate by a signed demo/MVP cut and explicit acceptance criteria.
- Unknown backend/provider readiness: app repo contains no evident service integrations; real auth, storage, AI, voice and billing depend on external systems.
- AI feedback trust/safety and spend: inaccurate feedback damages users, while repeated or oversized prompts increase Grok cost; require evidence, confidence, non-hiring disclaimers, token budgets and usage monitoring.
- Voice permissions and connection recovery: native/platform behavior and provider quality require device/network testing; text mode is the fallback.
- CV/privacy risk: personal files need private storage, consent, deletion and no leakage into logs/analytics.
- Billing risk: client-only purchase state is not proof of entitlement; store/server verification and restore are required.
- PRD ambiguity: visual/PRD numbering and proposed commercial values need owner decisions.
- Accessibility and cross-platform differences can expose layout/interaction defects late; prioritize representative iOS and Android checks.

## 9. End-to-end test cases

These are planned cases and expected outcomes. They have not been run. Use real services in integration environments; use clearly identified fixtures only for prototype paths. Record platform, build, account/data setup, result and defect ID for each execution.

| ID | Priority | Scenario / steps | Expected result |
|---|---|---|---|
| E2E-01 | P0 | Fresh install; launch offline, then online; complete welcome/onboarding; choose Get Started. | No blank/infinite splash; recoverable offline state; onboarding can skip/continue; routes to sign-up; legal links are available. |
| E2E-02 | P0 | Register valid email/password with Firebase; submit twice rapidly; verify email; relaunch. | One account/session; field validation and loading state; verification flow works; no plaintext password/token logging; correct route based on profile completion. |
| E2E-03 | P0 | Try malformed email, weak password, existing email, network failure and unavailable social provider. | Actionable accessible errors; no duplicate creation; no sensitive account enumeration; retry is possible. |
| E2E-04 | P0 | Log in through Firebase; request password reset; test invalid credentials/rate limit; restore auth state after relaunch and test expired/revoked session handling. | Firebase auth state restoration works; password reset confirmation and generic auth failure are shown; throttling/recovery are handled; private routes remain protected; backend rejects invalid, expired or revoked Firebase ID tokens. |
| E2E-05 | P0 | Complete minimal career profile, skip optional fields, edit role/skills later. | Minimum fields enforced; partial save works; future setup uses edits; completed report snapshots remain unchanged. |
| E2E-06 | P0 | Upload valid PDF; observe progress/parse; preview, replace and delete; try unsupported/oversized/corrupt files. | Private upload, clear statuses, safe retry/cancel, invalid files rejected, delete confirmation and derived-data behavior explained. |
| E2E-07 | P0 | Enter job title/company/description; submit empty, boundary-length and valid descriptions; retry after network failure. | Validation/character count; no silent data loss; analysis/match state is honest; safe errors and retry. |
| E2E-08 | P1 | Generate match insights with full/partial profile and missing skills. | Skills overlap/gaps map to source data; caveat shown; no hiring prediction; empty/low-confidence state handled. |
| E2E-09 | P0 | Configure each supported interview type and text mode with valid/invalid duration and free allowance exhausted. | Configuration persists; unsupported options blocked; entitlement limits explained; server is authoritative. |
| E2E-10 | P0 | Run a text interview; answer several questions, skip an allowed question, background app and resume. | Stable question order; each answer maps to correct question; recoverable state; skipped answer marked; no silent session loss. |
| E2E-11 | P0 | During session, tap back/end, pause, resume, lose network, reconnect, and let session expire. | Confirmation prevents accidental exit; checkpoints restore correctly; entitlement/session revalidated; expired case offers clear partial report/restart. |
| E2E-12 | P0 | Start voice session with microphone denied, granted, interrupted by call/backgrounding, low bandwidth and route change. | Permission explanation and text alternative; visible connection state; consent respected; safe recovery or graceful switch; no unconsented retention. |
| E2E-13 | P0 | Complete interview; retry finalization/report request; leave app while report is processing; reopen report. | Server-confirmed completion; idempotent processing; accurate status; report ready notification only if opted in; no duplicate billing/session. |
| E2E-14 | P0 | Review overall and answer feedback for supported dimensions, insufficient evidence, skipped answer and report error. | Rubric and disclaimer visible; evidence corresponds to answer; no fabricated quote/score; confidence and retry states are clear. |
| E2E-15 | P0 | Request improved answer with sparse context; copy/edit and practice the question. | Suggestions clearly labeled as drafts; no invented achievements/metrics; missing details use prompts/placeholders; new focused session starts. |
| E2E-16 | P1 | Open analytics with zero, one and multiple sessions across rubric versions; filter date range. | Empty state is useful; only owner data shown; chart has accessible text; incomparable rubric versions are annotated/not misleading. |
| E2E-17 | P0 | Open paywall online/offline; inspect prices/terms; purchase success, pending, cancel, fail, refund/expire; restore on second device. | Store localized pricing/renewal terms; no false entitlement; verified state syncs; restore works; failures do not block owned access. |
| E2E-18 | P0 | Switch between dark and light themes on the welcome, profile, interview setup, active text interview and report screens; relaunch; also change language/notifications/default mode, deny notification permission, sign out and relaunch. | Both themes render with readable contrast, clear component states and no clipped controls; selected theme persists across relaunch and applies consistently to the app. Other preferences persist appropriately; permission is asked contextually; denied state is usable; sign-out revokes session and clears sensitive cache. |
| E2E-19 | P0 | Request export; request deletion with and without re-auth; cancel deletion if supported; inspect subscription distinction. | Ownership and confirmation enforced; request status/reference visible; impact and subscription cancellation distinction clear; data follows retention/legal policy. |
| E2E-20 | P0 | Attempt another user’s resume/report/session IDs, expired signed URLs, malformed uploads, repeated webhook/events and prompt injection in CV/job text. | Authorization denies access; URLs expire; files validate/scan; retries are idempotent; AI treats supplied content as untrusted and cannot override system rules. |
| E2E-21 | P0 | Run main journey on representative iOS and Android sizes in both dark and light themes with screen reader, large text and reduced motion. | No clipped/blocked primary actions in either theme; logical focus/labels; charts and status have text descriptions; contrast and touch target requirements are met. |
| E2E-22 | P0 | Verify analytics for signup, profile, upload, interview, report, paywall, purchase/restore and deletion. | Events fire once with only permitted non-sensitive properties; no CV text, answers, audio, email or tokens in payloads/logs. |
| E2E-23 | P0 | Kill/relaunch app during startup, upload, active session and report wait; simulate API errors/timeouts. | No indefinite spinner; safe persisted state; clear retry; no corrupted/duplicated session or lost recoverable answer. |
| E2E-24 | P0 | Validate performance/crash behavior on selected lower-end supported device/network. | Cold launch target under 3 seconds and crash-free/session targets measured against agreed test setup; no release-blocking hangs. |
| E2E-25 | P0 | Run question generation, evaluation and coaching; inspect captured provider usage, repeat report view, exceed configured output/context limits and simulate xAI timeout/error. | Only necessary context is sent; output is bounded and validated; existing reports are reused without duplicate calls; retry cap and fallback errors work; token/cost metrics are recorded; no xAI key or sensitive prompt content appears in client bundle/logs. |

## 10. Acceptance and Definition of Done

For the agreed four-day slice, each committed screen/journey has approved behavior, working route and data state, both dark and light themes with persistent preference, accessible loading/empty/error/offline states, and passes applicable E2E cases on agreed iOS and Android devices. APIs enforce ownership; no secrets are bundled; analytics omit sensitive content. AI feedback is evidence-based and clearly practice-only. Billing is verified before entitlements are shown active. Privacy controls match implemented backend behavior. Known limitations and deferred PRD items are written down. For real code changes, repo instructions additionally require lint and TypeScript checks before declaring completion; those checks are outside this planning-only task.

## 11. Source distinction

- **Requirements from the attached PRD:** product goals, release priorities, 25 screen specifications, journeys, architecture recommendations, privacy/security, metrics, QA layers, delivery gates, risks and open decisions.
- **Visual reference:** layout/style and high-level sequence only; it does not replace acceptance criteria or resolve backend behavior.
- **Repository observations:** current project structure and package versions, recorded as baseline only.
- **Planning judgment:** four-day scope cut, proposed sequencing, testing matrix and feasibility notes. These are recommendations for owner review, not requirements stated in the attachments.





