import type { Request, Response } from "express";
import { subscriptionsService } from "./subscriptions.service.js";
import type { RecordPaymentInput, UpdateSubscriptionInput } from "./subscriptions.schema.js";

export class SubscriptionsController {
  async get(req: Request, res: Response): Promise<void> {
    const subscription = await subscriptionsService.getByProducerId(req.params.producerId as string);
    res.json({ subscription });
  }

  async update(req: Request, res: Response): Promise<void> {
    const subscription = await subscriptionsService.update(
      req.user!.uid,
      req.params.producerId as string,
      req.body as UpdateSubscriptionInput
    );
    res.json({ subscription });
  }

  async recordPayment(req: Request, res: Response): Promise<void> {
    const result = await subscriptionsService.recordPayment(
      req.user!.uid,
      req.body as RecordPaymentInput
    );
    res.status(201).json(result);
  }

  async listPayments(req: Request, res: Response): Promise<void> {
    const { producerId, limit } = req.query as { producerId?: string; limit?: string };
    const items = await subscriptionsService.listPayments({
      producerId,
      limit: limit ? Number(limit) : 50
    });
    res.json({ items });
  }
}

export const subscriptionsController = new SubscriptionsController();
