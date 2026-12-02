import type { Request, Response } from "express";
import { auditService } from "./audit.service.js";

export class AuditController {
  async list(req: Request, res: Response): Promise<void> {
    const { actorUid, action, limit } = req.query as {
      actorUid?: string;
      action?: string;
      limit?: string;
    };
    const items = await auditService.list({
      actorUid,
      action,
      limit: limit ? Number(limit) : 50
    });
    res.json({ items });
  }
}

export const auditController = new AuditController();
