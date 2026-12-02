import type { Request, Response } from "express";
import { productsService } from "./products.service.js";
import type { CreateProductInput, UpdateProductInput } from "./products.schema.js";

export class ProductsController {
  async list(req: Request, res: Response): Promise<void> {
    const limit = req.query.limit ? Number(req.query.limit) : 50;
    const items = await productsService.list(req.user!.producerId!, limit);
    res.json({ items });
  }

  async getById(req: Request, res: Response): Promise<void> {
    const product = await productsService.getForProducer(
      req.params.id as string,
      req.user!.producerId!
    );
    res.json({ product });
  }

  async create(req: Request, res: Response): Promise<void> {
    const product = await productsService.create(
      req.user!.producerId!,
      req.body as CreateProductInput
    );
    res.status(201).json({ product });
  }

  async update(req: Request, res: Response): Promise<void> {
    const product = await productsService.update(
      req.params.id as string,
      req.user!.producerId!,
      req.body as UpdateProductInput
    );
    res.json({ product });
  }

  async remove(req: Request, res: Response): Promise<void> {
    await productsService.remove(req.params.id as string, req.user!.producerId!);
    res.status(204).send();
  }
}

export const productsController = new ProductsController();
