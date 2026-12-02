import { db } from "../../config/firebase.js";
import { Errors } from "../../shared/errors/AppError.js";
import { auditService } from "../audit/audit.service.js";
import { AlertsRepository, type AlertRecord } from "./alerts.repository.js";
import type { UpdateAlertInput } from "./alerts.schema.js";

export class AlertsService {
  constructor(private readonly repository = new AlertsRepository()) {}

  async list(
    producerId: string,
    filters: { status?: string; limit?: number }
  ): Promise<AlertRecord[]> {
    return this.repository.listByProducer(producerId, filters);
  }

  async createLogisticsOrStorageAlert(params: {
    producerId: string;
    batchId: string;
    lotNumber: string;
    type: "logistics" | "storage";
    meta: Record<string, unknown>;
  }) {
    return this.repository.create({
      producerId: params.producerId,
      batchId: params.batchId,
      lotNumber: params.lotNumber,
      type: params.type,
      severity: "high",
      status: "open",
      scoreAtTrigger: null,
      actionTaken: null,
      resolvedAt: null,
      meta: params.meta
    });
  }

  async createExpiryAlertIfMissing(params: {
    producerId: string;
    batchId: string;
    lotNumber: string;
    expiryDate: string;
    stock: number;
  }): Promise<boolean> {
    const exists = await this.repository.existsForBatchType(params.batchId, "expiry_soon");
    if (exists) return false;
    await this.repository.create({
      producerId: params.producerId,
      batchId: params.batchId,
      lotNumber: params.lotNumber,
      type: "expiry_soon",
      severity: "medium",
      status: "open",
      scoreAtTrigger: null,
      actionTaken: null,
      resolvedAt: null,
      meta: { expiryDate: params.expiryDate, stock: params.stock }
    });
    return true;
  }

  async update(
    actorUid: string,
    id: string,
    producerId: string,
    input: UpdateAlertInput
  ): Promise<AlertRecord> {
    const existing = await this.repository.findByIdForProducer(id, producerId);
    if (!existing) throw Errors.notFound("errors.alert_not_found");

    const now = new Date().toISOString();
    const updated = await this.repository.update(id, {
      status: input.status,
      actionTaken: input.actionTaken ?? existing.actionTaken,
      resolvedAt: input.status === "resolved" ? now : existing.resolvedAt
    });

    if (input.status === "resolved" && existing.type === "critical_freshness") {
      if (input.actionTaken === "false_alarm") {
        await db.collection("batches").doc(existing.batchId).set(
          { status: "active", alertScore: 0, updatedAt: now },
          { merge: true }
        );
      } else if (input.actionTaken === "withdrawn") {
        await db.collection("batches").doc(existing.batchId).set(
          { status: "recalled", updatedAt: now },
          { merge: true }
        );
      }
    }

    await auditService.log(actorUid, `alert.${input.status}`, id, {
      batchId: existing.batchId,
      actionTaken: input.actionTaken ?? null
    });

    return updated;
  }
}

export const alertsService = new AlertsService();
