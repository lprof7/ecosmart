import { db } from "../../config/firebase.js";
import { toIsoString } from "../../shared/utils/hash.js";

export interface AuditLogEntry {
  id: string;
  actorUid: string;
  action: string;
  target: string;
  meta: Record<string, unknown>;
  createdAt: string;
}

export class AuditRepository {
  private readonly collection = db.collection("auditLogs");

  async create(entry: Omit<AuditLogEntry, "id" | "createdAt">): Promise<AuditLogEntry> {
    const now = new Date().toISOString();
    const docRef = await this.collection.add({
      ...entry,
      createdAt: now
    });
    return { id: docRef.id, ...entry, createdAt: now };
  }

  async list(filters: {
    actorUid?: string;
    action?: string;
    limit?: number;
  }): Promise<AuditLogEntry[]> {
    const limit = Math.min(filters.limit ?? 50, 50);
    let query: FirebaseFirestore.Query = this.collection.orderBy("createdAt", "desc");
    if (filters.actorUid) query = query.where("actorUid", "==", filters.actorUid);
    if (filters.action) query = query.where("action", "==", filters.action);
    const snap = await query.limit(limit).get();
    return snap.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        actorUid: data.actorUid,
        action: data.action,
        target: data.target,
        meta: data.meta ?? {},
        createdAt: toIsoString(data.createdAt)
      };
    });
  }
}
