import { Router } from "express";
import { asyncHandler } from "../../shared/middleware/errorHandler.js";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { requireRole } from "../../shared/middleware/requireRole.js";
import { requireActiveSubscription } from "../../shared/middleware/requireActiveSubscription.js";
import { validate } from "../../shared/middleware/validate.js";
import { batchesController } from "./batches.controller.js";
import { createBatchSchema, updateBatchSchema } from "./batches.schema.js";

export const batchesRouter = Router();

batchesRouter.get(
  "/producer/batches",
  authenticate,
  requireRole("producer"),
  asyncHandler((req, res) => batchesController.list(req, res))
);

batchesRouter.post(
  "/producer/batches",
  authenticate,
  requireRole("producer"),
  requireActiveSubscription,
  validate({ body: createBatchSchema }),
  asyncHandler((req, res) => batchesController.create(req, res))
);

batchesRouter.get(
  "/producer/batches/:id",
  authenticate,
  requireRole("producer"),
  asyncHandler((req, res) => batchesController.getById(req, res))
);

batchesRouter.patch(
  "/producer/batches/:id",
  authenticate,
  requireRole("producer"),
  requireActiveSubscription,
  validate({ body: updateBatchSchema }),
  asyncHandler((req, res) => batchesController.update(req, res))
);

batchesRouter.post(
  "/producer/batches/:id/recall",
  authenticate,
  requireRole("producer"),
  requireActiveSubscription,
  asyncHandler((req, res) => batchesController.recall(req, res))
);

batchesRouter.get(
  "/producer/batches/:id/report",
  authenticate,
  requireRole("producer"),
  asyncHandler((req, res) => batchesController.report(req, res))
);
