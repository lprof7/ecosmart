import { api } from "@/core/api/client";

export interface ProductItem {
  id: string;
  name: { ar: string; fr: string; en: string };
  story: { ar: string; fr: string; en: string };
  ingredients: { ar: string[]; fr: string[]; en: string[] };
  allergens: string[];
  storageAdvice: { ar: string; fr: string; en: string };
  usageTips: { ar: string; fr: string; en: string };
  origin: { wilaya: string; description: string };
  storageLimits?: { minTempC?: number; maxTempC?: number; maxHumidityPct?: number };
  active: boolean;
  createdAt: string;
}

export interface BatchItem {
  id: string;
  productId: string;
  lotNumber: string;
  productionDate: string;
  expiryDate: string;
  quantityProduced: number;
  quantityInStock: number;
  destination: { wilaya: string; pointOfSale?: string }[];
  qrId: string;
  status: "active" | "watch" | "critical" | "recalled" | "expired";
  counters: { green: number; yellow: number; red: number; inconclusive: number; manualRed: number };
  alertScore: number;
  createdAt: string;
}

export interface AlertItem {
  id: string;
  batchId: string;
  lotNumber: string;
  type: "critical_freshness" | "expiry_soon" | "logistics" | "storage";
  severity: string;
  status: "open" | "acknowledged" | "resolved";
  scoreAtTrigger: number | null;
  actionTaken: string | null;
  createdAt: string;
}

export const producerRepository = {
  getOverview: (days = 30) =>
    api.get<{
      periodDays: number;
      totals: { scans: number; green: number; yellow: number; red: number };
      trustRate: number;
      activeBatches: number;
      openAlerts: number;
      criticalAlerts: number;
    }>(`/producer/analytics/overview?days=${days}`),

  getTimeline: (days = 30) =>
    api.get<{ items: { date: string; scans: number; green: number; yellow: number; red: number }[] }>(
      `/producer/analytics/timeline?days=${days}`
    ),

  getProductStats: (days = 30) =>
    api.get<{ items: { productId: string; name: { ar: string; fr: string; en: string }; scans: number; green: number; yellow: number; red: number }[] }>(
      `/producer/analytics/products?days=${days}`
    ),

  getRegionStats: (days = 30) =>
    api.get<{ items: { wilaya: string; scans: number; red: number }[] }>(
      `/producer/analytics/regions?days=${days}`
    ),

  listProducts: () => api.get<{ items: ProductItem[] }>("/producer/products"),
  createProduct: (body: unknown) => api.post<{ product: ProductItem }>("/producer/products", body),
  deleteProduct: (id: string) => api.delete<void>(`/producer/products/${id}`),

  listBatches: (status?: string) =>
    api.get<{ items: BatchItem[] }>(`/producer/batches${status ? `?status=${status}` : ""}`),
  createBatch: (body: unknown) =>
    api.post<{ batch: BatchItem; qrId: string; qrUrl: string }>("/producer/batches", body),
  recallBatch: (id: string) => api.post<{ batch: BatchItem }>(`/producer/batches/${id}/recall`),
  getQr: (batchId: string) =>
    api.get<{ qrId: string; qrUrl: string; active: boolean }>(`/producer/qr/${batchId}`),

  listAlerts: () => api.get<{ items: AlertItem[] }>("/producer/alerts"),
  updateAlert: (id: string, body: { status: "acknowledged" | "resolved"; actionTaken?: string }) =>
    api.patch<{ alert: AlertItem }>(`/producer/alerts/${id}`, body),

  listShipments: () => api.get<{ items: any[] }>("/producer/shipments"),
  createShipment: (body: unknown) => api.post<{ shipment: any }>("/producer/shipments", body),
  addShipmentStep: (id: string, body: unknown) =>
    api.post<{ shipment: any }>(`/producer/shipments/${id}/steps`, body),

  listReturns: () => api.get<{ items: any[] }>("/producer/returns"),
  createReturn: (body: unknown) => api.post<{ returnRecord: any }>("/producer/returns", body),

  listNotifications: () => api.get<{ items: any[] }>("/producer/notifications"),
  markNotificationRead: (id: string) => api.patch(`/producer/notifications/${id}/read`),

  getProfile: () => api.get<{ producer: any }>("/producer/profile"),
  updateProfile: (body: unknown) => api.patch<{ producer: any }>("/producer/profile", body),
  getSettings: () => api.get<{ settings: any }>("/producer/settings"),
  updateSettings: (body: unknown) => api.patch<{ settings: any }>("/producer/settings", body),

  listTickets: () => api.get<{ items: any[] }>("/producer/tickets"),
  createTicket: (body: { subject: string; message: string }) =>
    api.post<{ ticket: any }>("/producer/tickets", body),
  replyTicket: (id: string, message: string) =>
    api.post<{ ticket: any }>(`/producer/tickets/${id}/messages`, { message })
};
