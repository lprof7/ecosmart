import { z } from "zod";
import { db } from "../../config/firebase.js";
import { toIsoString } from "../../shared/utils/hash.js";
import { batchesService } from "../batches/batches.service.js";

export const createReturnSchema = z.object({
  batchId: z.string().trim().min(1),
  quantity: z.coerce.number().int().positive(),
  reason: z.string().trim().min(2).max(300)
});

export class ReturnsService {
  private readonly collection = db.collection("returns");

  async list(producerId: string, limit = 50) {
    const snap = await this.collection
      .where("producerId", "==", producerId)
      .orderBy("returnedAt", "desc")
      .limit(Math.min(limit, 50))
      .get();
    return snap.docs.map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        producerId: d.producerId,
        batchId: d.batchId,
        lotNumber: d.lotNumber ?? "",
        productId: d.productId ?? "",
        quantity: Number(d.quantity ?? 0),
        reason: d.reason ?? "",
        returnedAt: toIsoString(d.returnedAt)
      };
    });
  }

  async create(producerId: string, input: z.infer<typeof createReturnSchema>) {
    const batch = await batchesService.getForProducer(input.batchId, producerId);
    const now = new Date().toISOString();
    const record = {
      producerId,
      batchId: batch.id,
      lotNumber: batch.lotNumber,
      productId: batch.productId,
      quantity: input.quantity,
      reason: input.reason,
      returnedAt: now,
      createdAt: now,
      updatedAt: now
    };
    const ref = await this.collection.add(record);

    const nextStock = Math.max(0, batch.quantityInStock - input.quantity);
    await db.collection("batches").doc(batch.id).set(
      { quantityInStock: nextStock, updatedAt: now },
      { merge: true }
    );

    return { id: ref.id, ...record, updatedBatchStock: nextStock };
  }
}

export const returnsService = new ReturnsService();
