import type { Locale } from "../../shared/types/domain.js";

export interface NotificationPayload {
  type:
    | "critical_freshness"
    | "expiry_soon"
    | "watch_batch"
    | "logistics"
    | "subscription_due"
    | "subscription_suspended"
    | "support_reply"
    | "admin_announcement";
  titleKey: string;
  bodyKey: string;
  params?: Record<string, string | number>;
}

export interface NotificationRecipient {
  userId: string;
  producerId?: string;
  email?: string;
  locale: Locale;
  fcmTokens: string[];
}

export interface NotificationRecord {
  id: string;
  userId: string;
  producerId: string;
  type: NotificationPayload["type"];
  titleKey: string;
  bodyKey: string;
  params: Record<string, string | number>;
  read: boolean;
  createdAt: string;
}

export interface NotificationChannel {
  name: "inapp" | "push" | "email"; // 'sms' | 'whatsapp' reserved, not implemented
  send(recipient: NotificationRecipient, payload: NotificationPayload): Promise<void>;
}
