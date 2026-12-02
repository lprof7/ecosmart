import dns from "node:dns";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { FieldValue, getFirestore, Timestamp } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
import { env } from "./env.js";

// Prevent Node.js 20+ Happy Eyeballs IPv6 ETIMEDOUT against Google APIs
dns.setDefaultResultOrder("ipv4first");
net.setDefaultAutoSelectFamily(false);

function initFirebaseAdmin(): App {
  const existing = getApps()[0];
  if (existing) return existing;

  if (env.USE_FIREBASE_EMULATOR || env.FIRESTORE_EMULATOR_HOST) {
    if (!process.env.FIRESTORE_EMULATOR_HOST && env.FIRESTORE_EMULATOR_HOST) {
      process.env.FIRESTORE_EMULATOR_HOST = env.FIRESTORE_EMULATOR_HOST;
    }
    if (!process.env.FIREBASE_AUTH_EMULATOR_HOST && env.FIREBASE_AUTH_EMULATOR_HOST) {
      process.env.FIREBASE_AUTH_EMULATOR_HOST = env.FIREBASE_AUTH_EMULATOR_HOST;
    }
    return initializeApp({ projectId: env.FIREBASE_PROJECT_ID });
  }

  if (env.FIREBASE_SERVICE_ACCOUNT_BASE64) {
    const json = Buffer.from(env.FIREBASE_SERVICE_ACCOUNT_BASE64, "base64").toString("utf8");
    const serviceAccount = JSON.parse(json);
    return initializeApp({
      credential: cert(serviceAccount),
      projectId: serviceAccount.project_id || env.FIREBASE_PROJECT_ID
    });
  }

  if (env.FIREBASE_SERVICE_ACCOUNT_PATH) {
    const resolved = path.resolve(env.FIREBASE_SERVICE_ACCOUNT_PATH);
    const serviceAccount = JSON.parse(fs.readFileSync(resolved, "utf8"));
    return initializeApp({
      credential: cert(serviceAccount),
      projectId: serviceAccount.project_id || env.FIREBASE_PROJECT_ID
    });
  }

  if (env.FIREBASE_CLIENT_EMAIL && env.FIREBASE_PRIVATE_KEY) {
    return initializeApp({
      credential: cert({
        projectId: env.FIREBASE_PROJECT_ID,
        clientEmail: env.FIREBASE_CLIENT_EMAIL,
        privateKey: env.FIREBASE_PRIVATE_KEY.replace(/\\n/g, "\n")
      }),
      projectId: env.FIREBASE_PROJECT_ID
    });
  }

  return initializeApp({ projectId: env.FIREBASE_PROJECT_ID });
}

export const firebaseAdminApp = initFirebaseAdmin();
export const adminAuth = getAuth(firebaseAdminApp);
export const db = getFirestore(firebaseAdminApp);
export const adminMessaging = getMessaging(firebaseAdminApp);
export { FieldValue, Timestamp };
