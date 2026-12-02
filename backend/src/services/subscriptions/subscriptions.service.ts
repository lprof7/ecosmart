import { Errors } from "../../shared/errors/AppError.js";
import { auditService } from "../audit/audit.service.js";
import { SubscriptionsRepository } from "./subscriptions.repository.js";
import type { RecordPaymentInput, UpdateSubscriptionInput } from "./subscriptions.schema.js";

export class SubscriptionsService {
  constructor(private readonly repository = new SubscriptionsRepository()) {}

  async getByProducerId(producerId: string) {
    const doc = await this.repository.getProducerDoc(producerId);
    if (!doc) throw Errors.notFound("errors.producer_not_found");
    return doc.subscription;
  }

  async update(actorUid: string, producerId: string, input: UpdateSubscriptionInput) {
    const doc = await this.repository.getProducerDoc(producerId);
    if (!doc) throw Errors.notFound("errors.producer_not_found");
    const next = {
      ...doc.subscription,
      ...input
    };
    const producerStatus =
      next.status === "suspended" ? "suspended" : next.status === "active" ? "active" : undefined;
    await this.repository.updateSubscription(producerId, next, producerStatus);
    await auditService.log(actorUid, "subscription.updated", producerId, next);
    return next;
  }

  async recordPayment(actorUid: string, input: RecordPaymentInput) {
    const doc = await this.repository.getProducerDoc(input.producerId);
    if (!doc) throw Errors.notFound("errors.producer_not_found");

    const now = new Date();
    const currentEnd = doc.subscription?.currentPeriodEnd
      ? new Date(doc.subscription.currentPeriodEnd)
      : now;
    const base = currentEnd > now ? currentEnd : now;
    const extendedEnd = new Date(base);
    extendedEnd.setMonth(extendedEnd.getMonth() + 1);

    const payment = await this.repository.addPayment({
      producerId: input.producerId,
      amountDzd: input.amountDzd,
      periodMonth: input.periodMonth,
      paidAt: now.toISOString(),
      recordedBy: actorUid,
      note: input.note ?? ""
    });

    const nextSub = {
      ...doc.subscription,
      status: "active",
      currentPeriodEnd: extendedEnd.toISOString()
    };
    await this.repository.updateSubscription(input.producerId, nextSub, "active");

    await auditService.log(actorUid, "payment.recorded", input.producerId, {
      paymentId: payment.id,
      amountDzd: input.amountDzd,
      periodMonth: input.periodMonth
    });

    return { payment, subscription: nextSub };
  }

  async listPayments(filters: { producerId?: string; limit?: number }) {
    return this.repository.listPayments(filters);
  }
}

export const subscriptionsService = new SubscriptionsService();
