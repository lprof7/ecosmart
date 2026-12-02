import { Router } from "express";
import { asyncHandler } from "../../shared/middleware/errorHandler.js";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { requireRole } from "../../shared/middleware/requireRole.js";
import { requireActiveSubscription } from "../../shared/middleware/requireActiveSubscription.js";
import { validate } from "../../shared/middleware/validate.js";
import { productsController } from "./products.controller.js";
import { createProductSchema, updateProductSchema } from "./products.schema.js";

export const productsRouter = Router();

productsRouter.get(
  "/producer/products",
  authenticate,
  requireRole("producer"),
  asyncHandler((req, res) => productsController.list(req, res))
);

productsRouter.post(
  "/producer/products",
  authenticate,
  requireRole("producer"),
  requireActiveSubscription,
  validate({ body: createProductSchema }),
  asyncHandler((req, res) => productsController.create(req, res))
);

productsRouter.get(
  "/producer/products/:id",
  authenticate,
  requireRole("producer"),
  asyncHandler((req, res) => productsController.getById(req, res))
);

productsRouter.patch(
  "/producer/products/:id",
  authenticate,
  requireRole("producer"),
  requireActiveSubscription,
  validate({ body: updateProductSchema }),
  asyncHandler((req, res) => productsController.update(req, res))
);

productsRouter.delete(
  "/producer/products/:id",
  authenticate,
  requireRole("producer"),
  requireActiveSubscription,
  asyncHandler((req, res) => productsController.remove(req, res))
);
