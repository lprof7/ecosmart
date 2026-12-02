import type { Request, Response } from "express";
import { producersService } from "./producers.service.js";
import type {
  AdminUpdateProducerInput,
  CreateProducerInput,
  UpdateProducerProfileInput,
  UpdateProducerSettingsInput
} from "./producers.schema.js";

export class ProducersController {
  async list(req: Request, res: Response): Promise<void> {
    const { status, limit } = req.query as { status?: string; limit?: string };
    const items = await producersService.list({
      status,
      limit: limit ? Number(limit) : 50
    });
    res.json({ items });
  }

  async getById(req: Request, res: Response): Promise<void> {
    const producer = await producersService.getById(req.params.id as string);
    res.json({ producer });
  }

  async create(req: Request, res: Response): Promise<void> {
    const result = await producersService.createByAdmin(
      req.user!.uid,
      req.body as CreateProducerInput
    );
    res.status(201).json(result);
  }

  async update(req: Request, res: Response): Promise<void> {
    const producer = await producersService.updateByAdmin(
      req.user!.uid,
      req.params.id as string,
      req.body as AdminUpdateProducerInput
    );
    res.json({ producer });
  }

  async suspend(req: Request, res: Response): Promise<void> {
    const producer = await producersService.suspend(req.user!.uid, req.params.id as string);
    res.json({ producer });
  }

  async reactivate(req: Request, res: Response): Promise<void> {
    const producer = await producersService.reactivate(req.user!.uid, req.params.id as string);
    res.json({ producer });
  }

  async resetPassword(req: Request, res: Response): Promise<void> {
    const result = await producersService.resetPassword(req.user!.uid, req.params.id as string);
    res.json(result);
  }

  async getOwnProfile(req: Request, res: Response): Promise<void> {
    const producer = await producersService.getById(req.user!.producerId!);
    res.json({ producer });
  }

  async updateOwnProfile(req: Request, res: Response): Promise<void> {
    const producer = await producersService.updateOwnProfile(
      req.user!.producerId!,
      req.body as UpdateProducerProfileInput
    );
    res.json({ producer });
  }

  async getOwnSettings(req: Request, res: Response): Promise<void> {
    const producer = await producersService.getById(req.user!.producerId!);
    res.json({ settings: producer.settings });
  }

  async updateOwnSettings(req: Request, res: Response): Promise<void> {
    const settings = await producersService.updateOwnSettings(
      req.user!.producerId!,
      req.body as UpdateProducerSettingsInput
    );
    res.json({ settings });
  }
}

export const producersController = new ProducersController();
