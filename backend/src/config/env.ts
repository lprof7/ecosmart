import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  APP_BASE_URL: z.string().url().default("http://localhost:5173"),
  CORS_ORIGINS: z.string().default("http://localhost:5173"),
  DEVICE_HASH_SALT: z.string().min(16, "DEVICE_HASH_SALT must be at least 16 characters"),
  JOB_SECRET: z.string().min(12, "JOB_SECRET must be at least 12 characters"),
  USE_FIREBASE_EMULATOR: z
    .string()
    .optional()
    .transform((v) => v === "true"),
  FIREBASE_PROJECT_ID: z.string().default("ecosmart-b5599"),
  FIRESTORE_EMULATOR_HOST: z.string().optional(),
  FIREBASE_AUTH_EMULATOR_HOST: z.string().optional(),
  FIREBASE_SERVICE_ACCOUNT_BASE64: z.string().optional(),
  FIREBASE_SERVICE_ACCOUNT_PATH: z.string().optional(),
  FIREBASE_CLIENT_EMAIL: z.string().optional(),
  FIREBASE_PRIVATE_KEY: z.string().optional(),
  IMAGEKIT_PUBLIC_KEY: z.string().optional(),
  IMAGEKIT_PRIVATE_KEY: z.string().optional(),
  IMAGEKIT_URL_ENDPOINT: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().default("no-reply@ecosmart-packaging.dz")
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

if (parsed.data.NODE_ENV === "production") {
  if (parsed.data.DEVICE_HASH_SALT.includes("local-dev")) {
    console.error("Refusing to start in production with default DEVICE_HASH_SALT.");
    process.exit(1);
  }
  if (parsed.data.JOB_SECRET.includes("local-dev")) {
    console.error("Refusing to start in production with default JOB_SECRET.");
    process.exit(1);
  }
  if (
    !parsed.data.USE_FIREBASE_EMULATOR &&
    !parsed.data.FIREBASE_SERVICE_ACCOUNT_BASE64 &&
    !parsed.data.FIREBASE_SERVICE_ACCOUNT_PATH &&
    !(parsed.data.FIREBASE_CLIENT_EMAIL && parsed.data.FIREBASE_PRIVATE_KEY) &&
    !process.env.GOOGLE_APPLICATION_CREDENTIALS
  ) {
    console.error(
      "Missing Firebase Admin credentials in production. Provide FIREBASE_SERVICE_ACCOUNT_BASE64, FIREBASE_SERVICE_ACCOUNT_PATH, or FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY."
    );
    process.exit(1);
  }
}

export const env = {
  ...parsed.data,
  corsOriginList: parsed.data.CORS_ORIGINS.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
};
