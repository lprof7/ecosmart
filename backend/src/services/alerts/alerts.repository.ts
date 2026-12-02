import { db } from "../../config/firebase.js";
import type { ActionTaken, AlertSeverity, AlertStatus, AlertType } from "../../shared/types/domain.js";
import { toIsoString } from "../../shared/utils/hash.js";

export interface AlertRecord {
  id: string;
  producerId: string;
  batchId: string;
  lotNumber: string;
  type: AlertType;
  severity: AlertSeverity;
  status: AlertStatus;
  scoreAtTrigger: number | null;
  actionTaken: ActionTaken | null;
  resolvedAt: string | null;
  meta?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

function mapAlert(id: string, d: FirebaseFirestore.DocumentData): AlertRecord {
  return {
    id,
    producerId: d.producerId,
    batchId: d.batchId,
    lotNumber: d.lotNumber ?? "",
    type: d.type,
    severity: d.severity ?? "medium",
    status: d.status ?? "open",
    scoreAtTrigger: d.scoreAtTrigger ?? null,
    actionTaken: d.actionTaken ?? null,
    resolvedAt: d.resolvedAt ? toIsoString(d.resolvedAt) : null,
    meta: d.meta ?? undefined,
    createdAt: toIsoString(d.createdAt),
    updatedAt: toIsoString(d.updatedAt)
  };
}

export class AlertsRepository {
  private readonly collection = db.collection("alerts");

  async listByProducer(
    producerId: string,
    filters: { status?: string; limit?: number } = {}
  ): Promise<AlertRecord[]> {
    let query: FirebaseFirestore.Query = this.collection
      .where("producerId", "==", producerId)
      .orderBy("createdAt", "desc");
    if (filters.status) query = query.where("status", "==", filters.status);
    const snap = await query.limit(Math.min(filters.limit ?? 50, 50)).get();
    return snap.docs.map((doc) => mapAlert(doc.id, doc.data()));
  }

  async findByIdForProducer(id: string, producerId: string): Promise<AlertRecord | null> {
    const snap = await this.collection.doc(id).get();
    if (!snap.exists) return null;
    const alert = mapAlert(snap.id, snap.data()!);
    return alert.producerId === producerId ? alert : null;
  }

  async create(
    data: Omit<AlertRecord, "id" | "createdAt" | "updatedAt">
  ): Promise<AlertRecord> {
    const now = new Date().toISOString();
    const ref = await this.collection.add({ ...data, createdAt: now, updatedAt: now });
    return { id: ref.id, ...data, createdAt: now, updatedAt: now };
  }

  async existsForBatchType(batchId: string, type: AlertType): Promise<boolean> {
    const snap = await this.collection
      .where("batchId", "==", batchId)
      .where("type", "==", type)
      .limit(1)
      .get();
    return !snap.empty;
  }

  async update(
    id: string,
    patch: Partial<Pick<AlertRecord, "status" | "actionTaken" | "resolvedAt">>
  ): Promise<AlertRecord> {
    const now = new Date().toISOString();
    await this.collection.doc(id).set({ ...patch, updatedAt: now }, { merge: true });
    const snap = await this.collection.doc(id).get();
    return mapAlert(snap.id, snap.data()!);
  }
}
