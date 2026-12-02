import type { Request, Response } from "express";
import { mediaService } from "./media.service.js";

export class MediaController {
  async publicAuth(_req: Request, res: Response): Promise<void> {
    res.json(mediaService.getPublicScanUploadAuth());
  }

  async producerAuth(req: Request, res: Response): Promise<void> {
    res.json(mediaService.getProducerUploadAuth(req.user!.producerId!));
  }

  async deleteProducerFile(req: Request, res: Response): Promise<void> {
    await mediaService.deleteProducerFile(req.user!.producerId!, req.params.fileId as string);
    res.status(204).send();
  }
}

export const mediaController = new MediaController();
