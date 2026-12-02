import { db } from "../../config/firebase.js";
import type { Producer } from "../../shared/types/domain.js";
import { toIsoString } from "../../shared/utils/hash.js";

function mapProducer(id: string, d: FirebaseFirestore.DocumentData): Producer {
  return {
    id,
    companyName: d.companyName ?? "",
    email: d.email ?? "",
    ownerUid: d.ownerUid ?? "",
    logo: d.logo ?? null,
    phone: d.phone ?? "",
    address: d.address ?? "",
    wilaya: d.wilaya ?? "",
    partnerProducers: Array.isArray(d.partnerProducers) ? d.partnerProducers : [],
    settings: {
      alertThreshold: d.settings?.alertThreshold ?? 3,
      manualReportWeight: d.settings?.manualReportWeight ?? 0.5,
      expiryAlertDays: d.settings?.expiryAlertDays ?? 3,
      channels: {
        inapp: d.settings?.channels?.inapp ?? true,
        push: d.settings?.channels?.push ?? false,
        email: d.settings?.channels?.email ?? true
      }
    },
    subscription: {
      plan: d.subscription?.plan ?? "standard",
      status: d.subscription?.status ?? "active",
      monthlyPriceDzd: d.subscription?.monthlyPriceDzd ?? 15000,
      currentPeriodEnd: toIsoString(d.subscription?.currentPeriodEnd)
    },
    status: d.status ?? "active",
    createdAt: toIsoString(d.createdAt),
    updatedAt: toIsoString(d.updatedAt)
  };
}

export class ProducersRepository {
  private readonly collection = db.collection("producers");

  async findById(id: string): Promise<Producer | null> {
    const snap = await this.collection.doc(id).get();
    if (!snap.exists) return null;
    return mapProducer(snap.id, snap.data()!);
  }

  async list(filters: { status?: string; limit?: number } = {}): Promise<Producer[]> {
    let query: FirebaseFirestore.Query = this.collection.orderBy("createdAt", "desc");
    if (filters.status) {
      query = query.where("status", "==", filters.status);
    }
    const snap = await query.limit(Math.min(filters.limit ?? 50, 50)).get();
    return snap.docs.map((doc) => mapProducer(doc.id, doc.data()));
  }

  async create(id: string, data: Omit<Producer, "id">): Promise<Producer> {
    await this.collection.doc(id).set(data);
    return { id, ...data };
  }

  async update(id: string, patch: Record<string, unknown>): Promise<Producer | null> {
    const ref = this.collection.doc(id);
    const snap = await ref.get();
    if (!snap.exists) return null;
    await ref.set({ ...patch, updatedAt: new Date().toISOString() }, { merge: true });
    return this.findById(id);
  }
}
