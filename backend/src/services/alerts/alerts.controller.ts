import type { Request, Response } from "express";
import { alertsService } from "./alerts.service.js";
import type { UpdateAlertInput } from "./alerts.schema.js";

export class AlertsController {
  async list(req: Request, res: Response): Promise<void> {
    const { status, limit } = req.query as { status?: string; limit?: string };
    const items = await alertsService.list(req.user!.producerId!, {
      status,
      limit: limit ? Number(limit) : 50
    });
    res.json({ items });
  }

  async update(req: Request, res: Response): Promise<void> {
    const alert = await alertsService.update(
      req.user!.uid,
      req.params.id as string,
      req.user!.producerId!,
      req.body as UpdateAlertInput
    );
    res.json({ alert });
  }
}

export const alertsController = new AlertsController();
