import { Errors } from "../../shared/errors/AppError.js";
import { ProductsRepository, type Product } from "./products.repository.js";
import type { CreateProductInput, UpdateProductInput } from "./products.schema.js";

export class ProductsService {
  constructor(private readonly repository = new ProductsRepository()) {}

  async list(producerId: string, limit?: number): Promise<Product[]> {
    return this.repository.listByProducer(producerId, limit);
  }

  async getById(id: string): Promise<Product | null> {
    return this.repository.findById(id);
  }

  async getForProducer(id: string, producerId: string): Promise<Product> {
    const product = await this.repository.findByIdForProducer(id, producerId);
    if (!product) throw Errors.notFound("errors.product_not_found");
    return product;
  }

  async create(producerId: string, input: CreateProductInput): Promise<Product> {
    return this.repository.create(producerId, input);
  }

  async update(id: string, producerId: string, input: UpdateProductInput): Promise<Product> {
    const updated = await this.repository.update(id, producerId, input);
    if (!updated) throw Errors.notFound("errors.product_not_found");
    return updated;
  }

  async remove(id: string, producerId: string): Promise<void> {
    const ok = await this.repository.softDelete(id, producerId);
    if (!ok) throw Errors.notFound("errors.product_not_found");
  }
}

export const productsService = new ProductsService();
