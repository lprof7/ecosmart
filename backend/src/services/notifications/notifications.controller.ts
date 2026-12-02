import type { Request, Response } from "express";
import { notificationsService } from "./notifications.service.js";

export class NotificationsController {
  async list(req: Request, res: Response): Promise<void> {
    const producerId = req.user!.producerId!;
    const limit = req.query.limit ? Number(req.query.limit) : 50;
    const items = await notificationsService.listForProducer(producerId, limit);
    res.json({ items });
  }

  async markRead(req: Request, res: Response): Promise<void> {
    const producerId = req.user!.producerId!;
    const id = req.params.id as string;
    const notification = await notificationsService.markRead(id, producerId);
    res.json({ notification });
  }
}

export const notificationsController = new NotificationsController();
