const { Buffer } = require("node:buffer");
const {
  cert,
  getApps,
  initializeApp,
} = require("firebase-admin/app");

if (!getApps().length) {
  const serviceAccountBase64 = process.env.FIREBASE_SERVICE_ACCOUNT_BASE64;
  let credential;
  if (serviceAccountBase64) {
    try {
      credential = cert(
        JSON.parse(Buffer.from(serviceAccountBase64, "base64").toString("utf8")),
      );
    } catch {
      throw new Error("FIREBASE_SERVICE_ACCOUNT_BASE64 must contain a valid encoded Firebase service account JSON.");
    }
  }
  initializeApp({
    ...(credential ? { credential } : {}),
    projectId: process.env.FIREBASE_PROJECT_ID,
    databaseURL: process.env.FIREBASE_DATABASE_URL,
  });
}

const { getAuth } = require("firebase-admin/auth");
const { getDatabase, ServerValue } = require("firebase-admin/database");
const { getStorage } = require("firebase-admin/storage");

module.exports = {
  auth: () => getAuth(),
  database: Object.assign(() => getDatabase(), { ServerValue }),
  storage: () => getStorage(),
};
