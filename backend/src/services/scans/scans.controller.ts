import type { Request, Response } from "express";
import { scansService } from "./scans.service.js";
import type { SubmitScanInput } from "./scans.schema.js";

export class ScansController {
  async getPublicQr(req: Request, res: Response): Promise<void> {
    const lang = typeof req.query.lang === "string" ? req.query.lang : undefined;
    const data = await scansService.getPublicQrPayload(req.params.qrId as string, lang);
    res.json(data);
  }

  async submitScan(req: Request, res: Response): Promise<void> {
    const result = await scansService.submitScan(
      req.params.qrId as string,
      req.body as SubmitScanInput
    );
    res.status(201).json(result);
  }
}

export const scansController = new ScansController();
