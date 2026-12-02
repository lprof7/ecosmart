import type { Request, Response } from "express";
import { batchesService } from "./batches.service.js";
import type { CreateBatchInput, UpdateBatchInput } from "./batches.schema.js";

export class BatchesController {
  async list(req: Request, res: Response): Promise<void> {
    const { status, productId, limit } = req.query as {
      status?: string;
      productId?: string;
      limit?: string;
    };
    const items = await batchesService.list(req.user!.producerId!, {
      status,
      productId,
      limit: limit ? Number(limit) : 50
    });
    res.json({ items });
  }

  async getById(req: Request, res: Response): Promise<void> {
    const batch = await batchesService.getForProducer(
      req.params.id as string,
      req.user!.producerId!
    );
    res.json({ batch });
  }

  async create(req: Request, res: Response): Promise<void> {
    const result = await batchesService.create(
      req.user!.producerId!,
      req.body as CreateBatchInput
    );
    res.status(201).json(result);
  }

  async update(req: Request, res: Response): Promise<void> {
    const batch = await batchesService.update(
      req.params.id as string,
      req.user!.producerId!,
      req.body as UpdateBatchInput
    );
    res.json({ batch });
  }

  async recall(req: Request, res: Response): Promise<void> {
    const batch = await batchesService.recall(
      req.user!.uid,
      req.params.id as string,
      req.user!.producerId!
    );
    res.json({ batch });
  }

  async report(req: Request, res: Response): Promise<void> {
    const report = await batchesService.getReport(
      req.params.id as string,
      req.user!.producerId!
    );
    res.json(report);
  }
}

export const batchesController = new BatchesController();
