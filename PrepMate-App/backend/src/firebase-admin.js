const fs = require("node:fs");
const path = require("node:path");
const {
  applicationDefault,
  cert,
  getApps,
  initializeApp,
} = require("firebase-admin/app");

if (!getApps().length) {
  const servicePath = process.env.FIREBASE_SERVICE_ACCOUNT_PATH;
  const serviceFile = servicePath
    ? path.resolve(__dirname, "..", servicePath)
    : null;
  if (serviceFile && !fs.existsSync(serviceFile)) {
    throw new Error(
      `Firebase service-account file is missing: ${serviceFile}. Put the JSON key from your existing Firebase project at this path.`,
    );
  }
  const credential = serviceFile
    ? cert(JSON.parse(fs.readFileSync(serviceFile, "utf8")))
    : applicationDefault();
  initializeApp({
    credential,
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
