import { Errors } from "../../shared/errors/AppError.js";
import { auditService } from "../audit/audit.service.js";
import { productsService } from "../products/products.service.js";
import { qrService } from "../qr/qr.service.js";
import { BatchesRepository, type Batch } from "./batches.repository.js";
import type { CreateBatchInput, UpdateBatchInput } from "./batches.schema.js";

export class BatchesService {
  constructor(private readonly repository = new BatchesRepository()) {}

  async list(
    producerId: string,
    filters: { status?: string; productId?: string; limit?: number }
  ): Promise<Batch[]> {
    return this.repository.listByProducer(producerId, filters);
  }

  async getForProducer(id: string, producerId: string): Promise<Batch> {
    const batch = await this.repository.findByIdForProducer(id, producerId);
    if (!batch) throw Errors.notFound("errors.batch_not_found");
    return batch;
  }

  async create(producerId: string, input: CreateBatchInput) {
    await productsService.getForProducer(input.productId, producerId);
    const now = new Date().toISOString();
    const created = await this.repository.create({
      producerId,
      productId: input.productId,
      lotNumber: input.lotNumber,
      productionDate: input.productionDate,
      expiryDate: input.expiryDate,
      quantityProduced: input.quantityProduced,
      quantityInStock: input.quantityInStock ?? input.quantityProduced,
      destination: input.destination,
      qrId: "",
      indicatorType: input.indicatorType || "natural_ph_humidity",
      status: "active",
      counters: { green: 0, yellow: 0, red: 0, inconclusive: 0, manualRed: 0 },
      alertScore: 0,
      lastScanAt: null,
      createdAt: now,
      updatedAt: now
    });

    const qr = await qrService.createForBatch({
      batchId: created.id,
      productId: input.productId,
      producerId
    });
    await this.repository.setQrId(created.id, qr.qrId);

    const batch = { ...created, qrId: qr.qrId };
    return { batch, qrId: qr.qrId, qrUrl: qr.qrUrl };
  }

  async update(id: string, producerId: string, input: UpdateBatchInput): Promise<Batch> {
    const updated = await this.repository.update(id, producerId, input);
    if (!updated) throw Errors.notFound("errors.batch_not_found");
    return updated;
  }

  async recall(actorUid: string, id: string, producerId: string): Promise<Batch> {
    const updated = await this.repository.update(id, producerId, { status: "recalled" });
    if (!updated) throw Errors.notFound("errors.batch_not_found");
    await auditService.log(actorUid, "batch.recalled", id, {
      producerId,
      lotNumber: updated.lotNumber
    });
    return updated;
  }

  async getReport(id: string, producerId: string) {
    const batch = await this.getForProducer(id, producerId);
    const details = await this.repository.getBatchReportData(id, producerId);
    return {
      batch,
      qrUrl: qrService.buildQrUrl(batch.qrId),
      ...details
    };
  }
}

export const batchesService = new BatchesService();
