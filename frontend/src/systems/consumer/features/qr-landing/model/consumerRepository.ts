import { api } from "@/core/api/client";

export interface PublicQrResponse {
  qrId: string;
  language: string;
  producer: {
    name: string;
    logo: string | null;
    wilaya: string;
    partnerProducers: string[];
  };
  product: {
    id: string;
    name: string;
    story: string;
    ingredients: string[];
    allergens: string[];
    nutrition: {
      perHundred: {
        kcal: number;
        fat: number;
        sat: number;
        carbs: number;
        sugar: number;
        protein: number;
        salt: number;
      };
    } | null;
    storageAdvice: string;
    usageTips: string;
    certifications: { name: string; issuer?: string }[];
    origin: { wilaya: string; description: string };
    images: string[];
  };
  batch: {
    lotNumber: string;
    productionDate: string;
    expiryDate: string;
    status: string;
    recalled: boolean;
    expired: boolean;
    indicatorType: string;
  };
}

export interface SubmitScanResponse {
  status: "green" | "yellow" | "red";
  source: "auto" | "manual";
  countedAsReport: boolean;
  duplicate: boolean;
  adviceKey: string;
  alertCreated: boolean;
  batchStatus: string;
  expired: boolean;
  recalled: boolean;
}

export const consumerRepository = {
  warmUp: () => api.get<{ ok: boolean }>("/health", { skipAuth: true }).catch(() => undefined),
  getQrInfo: (qrId: string, lang: string) =>
    api.get<PublicQrResponse>(`/public/q/${encodeURIComponent(qrId)}?lang=${lang}`, {
      skipAuth: true,
      retries: 3
    }),
  submitScan: (
    qrId: string,
    payload: {
      status: "green" | "yellow" | "red";
      source: "auto" | "manual";
      confidence?: number;
      deviceId: string;
      photoUrl?: string;
      photoFileId?: string;
    }
  ) =>
    api.post<SubmitScanResponse>(`/public/q/${encodeURIComponent(qrId)}/scans`, payload, {
      skipAuth: true,
      retries: 2
    })
};
