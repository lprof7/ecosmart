import { db } from "../../config/firebase.js";
import type { BatchStatus } from "../../shared/types/domain.js";
import { toIsoString } from "../../shared/utils/hash.js";

export interface Batch {
  id: string;
  producerId: string;
  productId: string;
  lotNumber: string;
  productionDate: string;
  expiryDate: string;
  quantityProduced: number;
  quantityInStock: number;
  destination: { wilaya: string; pointOfSale?: string }[];
  qrId: string;
  indicatorType: string;
  status: BatchStatus;
  counters: {
    green: number;
    yellow: number;
    red: number;
    inconclusive: number;
    manualRed: number;
  };
  alertScore: number;
  lastScanAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export function mapBatch(id: string, d: FirebaseFirestore.DocumentData): Batch {
  return {
    id,
    producerId: d.producerId,
    productId: d.productId,
    lotNumber: d.lotNumber ?? "",
    productionDate: d.productionDate ?? "",
    expiryDate: d.expiryDate ?? "",
    quantityProduced: Number(d.quantityProduced ?? 0),
    quantityInStock: Number(d.quantityInStock ?? 0),
    destination: Array.isArray(d.destination) ? d.destination : [],
    qrId: d.qrId ?? "",
    indicatorType: d.indicatorType ?? "natural_ph_humidity",
    status: d.status ?? "active",
    counters: {
      green: Number(d.counters?.green ?? 0),
      yellow: Number(d.counters?.yellow ?? 0),
      red: Number(d.counters?.red ?? 0),
      inconclusive: Number(d.counters?.inconclusive ?? 0),
      manualRed: Number(d.counters?.manualRed ?? 0)
    },
    alertScore: Number(d.alertScore ?? 0),
    lastScanAt: d.lastScanAt ? toIsoString(d.lastScanAt) : null,
    createdAt: toIsoString(d.createdAt),
    updatedAt: toIsoString(d.updatedAt)
  };
}

export class BatchesRepository {
  private readonly collection = db.collection("batches");

  async listByProducer(
    producerId: string,
    filters: { status?: string; productId?: string; limit?: number } = {}
  ): Promise<Batch[]> {
    let query: FirebaseFirestore.Query = this.collection
      .where("producerId", "==", producerId)
      .orderBy("createdAt", "desc");
    if (filters.status) query = query.where("status", "==", filters.status);
    if (filters.productId) query = query.where("productId", "==", filters.productId);
    const snap = await query.limit(Math.min(filters.limit ?? 50, 50)).get();
    return snap.docs.map((doc) => mapBatch(doc.id, doc.data()));
  }

  async findById(id: string): Promise<Batch | null> {
    const snap = await this.collection.doc(id).get();
    if (!snap.exists) return null;
    return mapBatch(snap.id, snap.data()!);
  }

  async findByIdForProducer(id: string, producerId: string): Promise<Batch | null> {
    const batch = await this.findById(id);
    if (!batch || batch.producerId !== producerId) return null;
    return batch;
  }

  async create(data: Omit<Batch, "id">): Promise<Batch> {
    const ref = await this.collection.add(data);
    return { id: ref.id, ...data };
  }

  async update(
    id: string,
    producerId: string,
    patch: Record<string, unknown>
  ): Promise<Batch | null> {
    const existing = await this.findByIdForProducer(id, producerId);
    if (!existing) return null;
    await this.collection.doc(id).set({ ...patch, updatedAt: new Date().toISOString() }, { merge: true });
    return this.findById(id);
  }

  async setQrId(id: string, qrId: string): Promise<void> {
    await this.collection.doc(id).set(
      { qrId, updatedAt: new Date().toISOString() },
      { merge: true }
    );
  }

  async getBatchReportData(batchId: string, producerId: string) {
    const [scansSnap, alertsSnap] = await Promise.all([
      db
        .collection("scans")
        .where("batchId", "==", batchId)
        .where("producerId", "==", producerId)
        .orderBy("createdAt", "desc")
        .limit(50)
        .get(),
      db
        .collection("alerts")
        .where("batchId", "==", batchId)
        .where("producerId", "==", producerId)
        .orderBy("createdAt", "desc")
        .limit(20)
        .get()
    ]);

    return {
      recentScans: scansSnap.docs.map((doc) => {
        const d = doc.data();
        return {
          id: doc.id,
          status: d.status,
          source: d.source,
          confidence: d.confidence ?? null,
          countedAsReport: Boolean(d.countedAsReport),
          photo: d.photo ?? null,
          createdAt: toIsoString(d.createdAt)
        };
      }),
      alerts: alertsSnap.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
    };
  }
}
