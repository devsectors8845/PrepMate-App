require("node:dns").setDefaultResultOrder("ipv4first");
const path = require("node:path");
require("dotenv").config({ path: path.resolve(process.cwd(), ".env") });

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const admin = require("./firebase-admin");
const { requireFirebaseUser } = require("./auth");
const { validateBody } = require("./validation");
const handlers = require("./handlers");

const app = express();
const port = Number(process.env.PORT || 5000);
const host = process.env.HOST || "0.0.0.0";
const requestsPerMinute = Number(
  process.env.AI_MAX_REQUESTS_PER_USER_PER_MINUTE || 15,
);

app.disable("x-powered-by");
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(
  cors({
    origin: process.env.CORS_ORIGIN
      ? process.env.CORS_ORIGIN.split(",").map((value) => value.trim())
      : true,
  }),
);
// Leave room for request metadata under Vercel's 4.5 MB platform limit.
app.use(express.json({ limit: "4mb", strict: true }));
app.get("/health", (_req, res) =>
  res.json({ ok: true, service: "prepmate-local-backend", port }),
);

app.use("/api", (req, res, next) => {
  const startedAt = Date.now();
  console.info(`[api] ${req.method} ${req.path} started`);
  const deadline = setTimeout(() => {
    if (!res.headersSent) {
      console.error(`[api] ${req.method} ${req.path} exceeded 280 seconds`);
      res
        .status(504)
        .json({
          error: {
            code: "deadline-exceeded",
            message:
              "The AI backend timed out. Check the backend terminal and retry.",
          },
        });
    }
  }, 280_000);
  const finish = () => clearTimeout(deadline);
  res.once("finish", () => {
    finish();
    console.info(
      `[api] ${req.method} ${req.path} finished ${res.statusCode} in ${Date.now() - startedAt}ms`,
    );
  });
  res.once("close", finish);
  next();
});

// Persist the per-user minute window in RTDB so limits apply across Vercel
// instances and cold starts instead of depending on process memory.
async function persistentUserRateLimit(req, res, next) {
  try {
    const timestampsRef = admin
      .database()
      .ref(`aiUsage/${req.firebaseUser.uid}/rateLimitTimestamps`);
    const now = Date.now();
    const result = await timestampsRef.transaction((value) => {
      const recent = (Array.isArray(value) ? value : []).filter(
        (timestamp) => Number(timestamp) > now - 60_000,
      );
      if (recent.length >= requestsPerMinute) return;
      return [...recent, now];
    });
    if (!result.committed) {
      return res.status(429).json({
        error: {
          code: "resource-exhausted",
          message: "Too many AI requests. Please wait a minute and try again.",
        },
      });
    }
    return next();
  } catch (error) {
    return next(error);
  }
}

const api = express.Router();
api.use(requireFirebaseUser, persistentUserRateLimit);
api.post(
  ["/cv/analyze", "/resume/analyze"],
  validateBody({ requiredStrings: ["resumeId"], maxStringLength: 128 }),
  handlers.analyzeResume,
);
api.post(
  ["/job/analyze", "/match", "/resume/match"],
  validateBody({
    requiredStrings: ["resumeId", "jobId"],
    maxStringLength: 128,
  }),
  handlers.analyzePreparation,
);
api.post(
  "/interview/generate",
  validateBody({ requiredStrings: ["role"], maxStringLength: 200 }),
  handlers.generateInterview,
);
api.post(
  "/interview/evaluate",
  validateBody({ requiredStrings: ["sessionId"], arrayFields: ["answers"] }),
  handlers.evaluateInterview,
);
api.post(
  "/interview/progress",
  validateBody({ requiredStrings: ["sessionId"], maxStringLength: 128 }),
  handlers.saveInterviewProgress,
);
api.post(
  "/voice/transcribe",
  validateBody({
    requiredStrings: ["sessionId", "questionId", "audioBase64", "mimeType"],
    maxStringLength: 9_000_000,
  }),
  handlers.transcribeInterviewAudio,
);
api.post(
  "/interview/get",
  validateBody({ requiredStrings: ["sessionId"] }),
  handlers.getInterview,
);
api.delete("/interview/history", handlers.deleteInterviewHistory);

api.get("/usage", async (req, res, next) => {
  try {
    const dateKey = new Date().toISOString().slice(0, 10);
    const [globalSnapshot, userSnapshot] = await Promise.all([
      admin.database().ref(`aiUsage/global/${dateKey}`).get(),
      admin.database().ref(`aiUsage/${req.firebaseUser.uid}/${dateKey}`).get(),
    ]);
    res.json({
      globalRequestsToday: Number(globalSnapshot.child("requests").val()) || 0,
      globalDailyLimit: Number(
        process.env.AI_MAX_GLOBAL_REQUESTS_PER_DAY || 500,
      ),
      userRequestsToday: Number(userSnapshot.child("requests").val()) || 0,
      userDailyLimit: Number(
        process.env.AI_MAX_REQUESTS_PER_USER_PER_DAY || 500,
      ),
      requestsPerMinute,
    });
  } catch (error) {
    next(error);
  }
});

// This must stay above "/interview/:sessionId"
api.get("/interview/history", async (req, res, next) => {
  try {
    const [history, sessions] = await Promise.all([
      admin
        .database()
        .ref(`users/${req.firebaseUser.uid}/interviewHistory`)
        .get(),
      admin.database().ref(`interviews/${req.firebaseUser.uid}`).get(),
    ]);
    const reports = [];
    sessions.forEach((child) => {
      const session = child.val() || {};
      reports.push({
        sessionId: child.key,
        status: session.status,
        createdAt: session.createdAt,
        result: session.result || null,
        settings: session.settings || {},
        progress: session.progress || null,
      });
    });
    res.json({ history: history.val() || {}, interviews: reports });
  } catch (error) {
    next(error);
  }
});

api.get(["/interview/:sessionId", "/report/:sessionId"], (req, res, next) => {
  req.body = { sessionId: req.params.sessionId };
  return handlers.getInterview(req, res, next);
});

app.use("/api", api);

app.use((error, _req, res, _next) => {
  if (res.headersSent) return;
  const status =
    Number(error?.httpStatus) ||
    (error?.type === "entity.too.large" ? 413 : 500);
  const code =
    error?.code || (status === 413 ? "invalid-argument" : "internal");
  const message =
    status >= 500
      ? "The local AI backend could not complete this request. Check that it is running and configured."
      : String(error?.message || "The request is invalid.");
  if (status >= 500) {
    const detail = String(
      error?.message || error?.name || "Unknown server error",
    )
      .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[redacted API key]")
      .slice(0, 240);
    console.error("AI backend request failed", code, status, detail);
  }
  res.status(status).json({ error: { code, message } });
});

if (require.main === module) {
  app.listen(port, host, () => {
    console.log(`PrepMate backend listening on http://${host}:${port}`);
    console.log(
      `Gemini model: ${process.env.GEMINI_MODEL || "gemini-3.5-flash-lite"}`,
    );
    console.log(
      `CV Gemini model: ${process.env.GEMINI_CV_MODEL || "gemini-3.8-flash"}`,
    );
  });
}

module.exports = app;
