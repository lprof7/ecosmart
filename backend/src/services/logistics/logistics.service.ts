import { z } from "zod";
import { db } from "../../config/firebase.js";
import { Errors } from "../../shared/errors/AppError.js";
import { toIsoString } from "../../shared/utils/hash.js";
import { alertsService } from "../alerts/alerts.service.js";
import { batchesService } from "../batches/batches.service.js";
import { productsService } from "../products/products.service.js";

export const createShipmentSchema = z.object({
  batchId: z.string().trim().min(1),
  destination: z.string().trim().min(2).max(150),
  carrier: z.string().trim().max(100).default(""),
  status: z.enum(["preparing", "in_transit", "delivered", "issue"]).default("preparing")
});

export const updateShipmentSchema = z.object({
  status: z.enum(["preparing", "in_transit", "delivered", "issue"]).optional(),
  destination: z.string().trim().min(2).max(150).optional(),
  carrier: z.string().trim().max(100).optional()
});

export const addShipmentStepSchema = z.object({
  place: z.string().trim().min(2).max(150),
  at: z.string().optional(),
  temperatureC: z.coerce.number().optional(),
  humidityPct: z.coerce.number().min(0).max(100).optional(),
  note: z.string().trim().max(300).optional()
});

export class LogisticsService {
  private readonly collection = db.collection("shipments");

  async list(producerId: string, limit = 50) {
    const snap = await this.collection
      .where("producerId", "==", producerId)
      .orderBy("createdAt", "desc")
      .limit(Math.min(limit, 50))
      .get();
    return snap.docs.map((doc) => {
      const d = doc.data();
      return {
        id: doc.id,
        producerId: d.producerId,
        batchId: d.batchId,
        lotNumber: d.lotNumber ?? "",
        destination: d.destination ?? "",
        carrier: d.carrier ?? "",
        status: d.status ?? "preparing",
        steps: Array.isArray(d.steps) ? d.steps : [],
        createdAt: toIsoString(d.createdAt),
        updatedAt: toIsoString(d.updatedAt)
      };
    });
  }

  async create(producerId: string, input: z.infer<typeof createShipmentSchema>) {
    const batch = await batchesService.getForProducer(input.batchId, producerId);
    const now = new Date().toISOString();
    const record = {
      producerId,
      batchId: batch.id,
      lotNumber: batch.lotNumber,
      destination: input.destination,
      carrier: input.carrier,
      status: input.status,
      steps: [],
      createdAt: now,
      updatedAt: now
    };
    const ref = await this.collection.add(record);
    return { id: ref.id, ...record };
  }

  async update(id: string, producerId: string, input: z.infer<typeof updateShipmentSchema>) {
    const ref = this.collection.doc(id);
    const snap = await ref.get();
    if (!snap.exists || snap.data()?.producerId !== producerId) {
      throw Errors.notFound("errors.shipment_not_found");
    }
    const now = new Date().toISOString();
    await ref.set({ ...input, updatedAt: now }, { merge: true });
    const updated = await ref.get();
    return { id: updated.id, ...updated.data() };
  }

  async addStep(id: string, producerId: string, input: z.infer<typeof addShipmentStepSchema>) {
    const ref = this.collection.doc(id);
    const snap = await ref.get();
    if (!snap.exists || snap.data()?.producerId !== producerId) {
      throw Errors.notFound("errors.shipment_not_found");
    }
    const shipment = snap.data()!;
    const batch = await batchesService.getForProducer(shipment.batchId, producerId);
    const product = await productsService.getById(batch.productId);

    const limits = product?.storageLimits;
    let outOfRange = false;
    if (limits) {
      if (
        input.temperatureC !== undefined &&
        ((limits.minTempC !== undefined && input.temperatureC < limits.minTempC) ||
          (limits.maxTempC !== undefined && input.temperatureC > limits.maxTempC))
      ) {
        outOfRange = true;
      }
      if (
        input.humidityPct !== undefined &&
        limits.maxHumidityPct !== undefined &&
        input.humidityPct > limits.maxHumidityPct
      ) {
        outOfRange = true;
      }
    }

    const now = new Date().toISOString();
    const step = {
      place: input.place,
      at: input.at || now,
      temperatureC: input.temperatureC ?? null,
      humidityPct: input.humidityPct ?? null,
      note: input.note ?? "",
      outOfRange
    };

    const steps = [...(Array.isArray(shipment.steps) ? shipment.steps : []), step];
    await ref.set(
      {
        steps,
        status: outOfRange ? "issue" : shipment.status,
        updatedAt: now
      },
      { merge: true }
    );

    if (outOfRange) {
      await alertsService.createLogisticsOrStorageAlert({
        producerId,
        batchId: batch.id,
        lotNumber: batch.lotNumber,
        type: "logistics",
        meta: { place: input.place, temperatureC: input.temperatureC, humidityPct: input.humidityPct }
      });
    }

    const updated = await ref.get();
    return { id: updated.id, ...updated.data() };
  }
}

export const logisticsService = new LogisticsService();
