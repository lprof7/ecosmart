export type Locale = "ar" | "fr" | "en";

export interface LocalizedText {
  ar: string;
  fr: string;
  en: string;
}

export interface LocalizedList {
  ar: string[];
  fr: string[];
  en: string[];
}

export type Role = "admin" | "producer";

export interface AuthUser {
  uid: string;
  email?: string;
  role: Role;
  producerId?: string;
}

export type FreshnessStatus = "green" | "yellow" | "red" | "inconclusive";
export type ReportedFreshnessStatus = "green" | "yellow" | "red";
export type ScanSource = "auto" | "manual";

export type BatchStatus = "active" | "watch" | "critical" | "recalled" | "expired";
export type SubscriptionStatus = "active" | "past_due" | "suspended";

export type AlertType = "critical_freshness" | "expiry_soon" | "logistics" | "storage";
export type AlertSeverity = "low" | "medium" | "high" | "critical";
export type AlertStatus = "open" | "acknowledged" | "resolved";
export type ActionTaken =
  | "withdrawn"
  | "price_reduced"
  | "checked_transport"
  | "checked_storage"
  | "false_alarm"
  | "other";

export interface MediaAsset {
  url: string;
  fileId: string;
}

export interface ProducerSettings {
  alertThreshold: number;
  manualReportWeight: number;
  expiryAlertDays: number;
  channels: {
    inapp: boolean;
    push: boolean;
    email: boolean;
  };
}

export interface ProducerSubscription {
  plan: string;
  status: SubscriptionStatus;
  monthlyPriceDzd: number;
  currentPeriodEnd: string;
}

export interface Producer {
  id: string;
  companyName: string;
  email: string;
  ownerUid: string;
  logo: MediaAsset | null;
  phone: string;
  address: string;
  wilaya: string;
  partnerProducers: string[];
  settings: ProducerSettings;
  subscription: ProducerSubscription;
  status: "active" | "suspended";
  createdAt: string;
  updatedAt: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}
