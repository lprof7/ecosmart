import { db } from "../../config/firebase.js";
import { toIsoString } from "../../shared/utils/hash.js";
import type { NotificationRecord } from "./notifications.types.js";

export class NotificationsRepository {
  private readonly collection = db.collection("notifications");

  async create(
    data: Omit<NotificationRecord, "id" | "createdAt">
  ): Promise<NotificationRecord> {
    const now = new Date().toISOString();
    const ref = await this.collection.add({
      ...data,
      createdAt: now,
      updatedAt: now
    });
    return { id: ref.id, ...data, createdAt: now };
  }

  async listByProducer(producerId: string, limit = 50): Promise<NotificationRecord[]> {
    const snap = await this.collection
      .where("producerId", "==", producerId)
      .orderBy("createdAt", "desc")
      .limit(Math.min(limit, 50))
      .get();

    return snap.docs.map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        userId: d.userId,
        producerId: d.producerId,
        type: d.type,
        titleKey: d.titleKey,
        bodyKey: d.bodyKey,
        params: d.params ?? {},
        read: Boolean(d.read),
        createdAt: toIsoString(d.createdAt)
      };
    });
  }

  async markRead(id: string, producerId: string): Promise<NotificationRecord | null> {
    const ref = this.collection.doc(id);
    const snap = await ref.get();
    if (!snap.exists) return null;
    const d = snap.data()!;
    if (d.producerId !== producerId) return null;
    const now = new Date().toISOString();
    await ref.update({ read: true, updatedAt: now });
    return {
      id: snap.id,
      userId: d.userId,
      producerId: d.producerId,
      type: d.type,
      titleKey: d.titleKey,
      bodyKey: d.bodyKey,
      params: d.params ?? {},
      read: true,
      createdAt: toIsoString(d.createdAt)
    };
  }
}
