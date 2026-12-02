import crypto from "node:crypto";
import type { Locale, LocalizedList, LocalizedText } from "../types/domain.js";

export function hashDeviceId(deviceId: string, salt: string): string {
  return crypto.createHash("sha256").update(`${salt}:${deviceId}`).digest("hex");
}

export function generateOpaqueQrId(): string {
  return crypto.randomBytes(9).toString("base64url").slice(0, 12);
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function todayKeyUtc(date = new Date()): string {
  return date.toISOString().slice(0, 10).replace(/-/g, "");
}

export function isoDateUtc(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function normalizeLocale(value?: string): Locale {
  if (value === "ar" || value === "fr" || value === "en") return value;
  return "ar";
}

export function pickLocalizedText(text: Partial<LocalizedText> | undefined, lang: Locale): string {
  if (!text) return "";
  const order: Locale[] = [lang, "fr", "en", "ar"];
  for (const code of order) {
    const candidate = text[code];
    if (candidate && candidate.trim().length > 0) return candidate;
  }
  return "";
}

export function pickLocalizedList(
  list: Partial<LocalizedList> | undefined,
  lang: Locale
): string[] {
  if (!list) return [];
  const order: Locale[] = [lang, "fr", "en", "ar"];
  for (const code of order) {
    const candidate = list[code];
    if (candidate && candidate.length > 0) return candidate;
  }
  return [];
}

export function toIsoString(value: unknown): string {
  if (!value) return new Date().toISOString();
  if (typeof value === "string") return value;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object" && value !== null && "toDate" in value && typeof (value as { toDate: () => Date }).toDate === "function") {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}
