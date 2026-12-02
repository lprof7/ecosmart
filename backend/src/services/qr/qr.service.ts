import { db } from "../../config/firebase.js";
import { env } from "../../config/env.js";
import { generateOpaqueQrId, toIsoString } from "../../shared/utils/hash.js";

export interface QrCodeRecord {
  qrId: string;
  batchId: string;
  productId: string;
  producerId: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export class QrRepository {
  private readonly collection = db.collection("qrCodes");

  async findByQrId(qrId: string): Promise<QrCodeRecord | null> {
    const snap = await this.collection.doc(qrId).get();
    if (!snap.exists) return null;
    const d = snap.data()!;
    return {
      qrId: snap.id,
      batchId: d.batchId,
      productId: d.productId,
      producerId: d.producerId,
      active: Boolean(d.active),
      createdAt: toIsoString(d.createdAt),
      updatedAt: toIsoString(d.updatedAt)
    };
  }

  async findByBatchId(batchId: string, producerId: string): Promise<QrCodeRecord | null> {
    const snap = await this.collection
      .where("batchId", "==", batchId)
      .where("producerId", "==", producerId)
      .limit(1)
      .get();
    const doc = snap.docs[0];
    if (!doc) return null;
    const d = doc.data();
    return {
      qrId: doc.id,
      batchId: d.batchId,
      productId: d.productId,
      producerId: d.producerId,
      active: Boolean(d.active),
      createdAt: toIsoString(d.createdAt),
      updatedAt: toIsoString(d.updatedAt)
    };
  }

  async createForBatch(data: {
    batchId: string;
    productId: string;
    producerId: string;
  }): Promise<QrCodeRecord> {
    let qrId = generateOpaqueQrId();
    for (let i = 0; i < 5; i++) {
      const existing = await this.collection.doc(qrId).get();
      if (!existing.exists) break;
      qrId = generateOpaqueQrId();
    }
    const now = new Date().toISOString();
    const record = {
      batchId: data.batchId,
      productId: data.productId,
      producerId: data.producerId,
      active: true,
      createdAt: now,
      updatedAt: now
    };
    await this.collection.doc(qrId).set(record);
    return { qrId, ...record };
  }

  async setActive(qrId: string, active: boolean): Promise<void> {
    await this.collection.doc(qrId).set(
      { active, updatedAt: new Date().toISOString() },
      { merge: true }
    );
  }
}

export class QrService {
  constructor(private readonly repository = new QrRepository()) {}

  buildQrUrl(qrId: string): string {
    return `${env.APP_BASE_URL.replace(/\/$/, "")}/s/${qrId}`;
  }

  async createForBatch(data: { batchId: string; productId: string; producerId: string }) {
    const qr = await this.repository.createForBatch(data);
    return { ...qr, qrUrl: this.buildQrUrl(qr.qrId) };
  }

  async getByBatchId(batchId: string, producerId: string) {
    const qr = await this.repository.findByBatchId(batchId, producerId);
    if (!qr) return null;
    return { ...qr, qrUrl: this.buildQrUrl(qr.qrId) };
  }

  async findActiveByQrId(qrId: string) {
    const qr = await this.repository.findByQrId(qrId);
    if (!qr || !qr.active) return null;
    return qr;
  }
}

export const qrService = new QrService();
