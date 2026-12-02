import { db } from "../../config/firebase.js";
import { toIsoString } from "../../shared/utils/hash.js";

export interface PaymentRecord {
  id: string;
  producerId: string;
  amountDzd: number;
  periodMonth: string;
  paidAt: string;
  recordedBy: string;
  note: string;
  createdAt: string;
}

export class SubscriptionsRepository {
  private readonly producers = db.collection("producers");
  private readonly payments = db.collection("payments");

  async getProducerDoc(producerId: string) {
    const snap = await this.producers.doc(producerId).get();
    return snap.exists ? snap.data()! : null;
  }

  async updateSubscription(
    producerId: string,
    subscription: Record<string, unknown>,
    producerStatus?: "active" | "suspended"
  ) {
    const patch: Record<string, unknown> = {
      subscription,
      updatedAt: new Date().toISOString()
    };
    if (producerStatus) patch.status = producerStatus;
    await this.producers.doc(producerId).set(patch, { merge: true });
    return subscription;
  }

  async addPayment(data: Omit<PaymentRecord, "id" | "createdAt">): Promise<PaymentRecord> {
    const now = new Date().toISOString();
    const ref = await this.payments.add({ ...data, createdAt: now });
    return { id: ref.id, ...data, createdAt: now };
  }

  async listPayments(filters: { producerId?: string; limit?: number } = {}): Promise<PaymentRecord[]> {
    let query: FirebaseFirestore.Query = this.payments.orderBy("paidAt", "desc");
    if (filters.producerId) {
      query = query.where("producerId", "==", filters.producerId);
    }
    const snap = await query.limit(Math.min(filters.limit ?? 50, 50)).get();
    return snap.docs.map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        producerId: d.producerId,
        amountDzd: Number(d.amountDzd ?? 0),
        periodMonth: d.periodMonth,
        paidAt: toIsoString(d.paidAt),
        recordedBy: d.recordedBy,
        note: d.note ?? "",
        createdAt: toIsoString(d.createdAt)
      };
    });
  }
}
