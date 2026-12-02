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
  FIREBASE_API_KEY: z.string().min(10, "FIREBASE_API_KEY is required"),
  FIREBASE_AUTH_DOMAIN: z.string().default("ecosmart-b5599.firebaseapp.com"),
  FIREBASE_PROJECT_ID: z.string().default("ecosmart-b5599"),
  FIREBASE_STORAGE_BUCKET: z.string().default("ecosmart-b5599.firebasestorage.app"),
  FIREBASE_MESSAGING_SENDER_ID: z.string().default("731474522267"),
  FIREBASE_APP_ID: z.string().default("1:731474522267:web:b83fb2861a6777f255563e"),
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
}

export const env = {
  ...parsed.data,
  corsOriginList: parsed.data.CORS_ORIGINS.split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
};
