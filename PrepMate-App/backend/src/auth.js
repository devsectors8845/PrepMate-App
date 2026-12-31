require("./firebase-admin"); // starts Firebase
const { getAuth } = require("firebase-admin/auth");
async function requireFirebaseUser(req, res, next) {
  const header = req.get("authorization") || "";
  const match = /^Bearer\s+(.+)$/i.exec(header);
  if (!match)
    return res.status(401).json({
      error: {
        code: "unauthenticated",
        message: "A Firebase ID token is required.",
      },
    });
  try {
    req.firebaseUser = await getAuth().verifyIdToken(match[1], true);
    return next();
  } catch (error) {
    const code = typeof error?.code === "string" ? error.code : "unknown";
    const projectId = process.env.FIREBASE_PROJECT_ID || "unset";
    console.warn(`[auth] Firebase ID token verification failed (${code}; 
      console.error('[auth detail]', error);
      project ${projectId})`);
    return res.status(401).json({
      error: {
        code: "unauthenticated",
        message: "Your sign-in expired. Sign in again and retry.",
      },
    });
  }
}

module.exports = { requireFirebaseUser };
