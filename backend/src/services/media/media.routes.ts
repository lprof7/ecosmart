import { Router } from "express";
import { asyncHandler } from "../../shared/middleware/errorHandler.js";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { requireRole } from "../../shared/middleware/requireRole.js";
import { requireActiveSubscription } from "../../shared/middleware/requireActiveSubscription.js";
import { scanSubmitRateLimit } from "../../shared/middleware/rateLimit.js";
import { mediaController } from "./media.controller.js";

export const mediaRouter = Router();

mediaRouter.get(
  "/public/media/auth",
  scanSubmitRateLimit,
  asyncHandler((req, res) => mediaController.publicAuth(req, res))
);

mediaRouter.get(
  "/producer/media/auth",
  authenticate,
  requireRole("producer"),
  requireActiveSubscription,
  asyncHandler((req, res) => mediaController.producerAuth(req, res))
);

mediaRouter.delete(
  "/producer/media/:fileId",
  authenticate,
  requireRole("producer"),
  requireActiveSubscription,
  asyncHandler((req, res) => mediaController.deleteProducerFile(req, res))
);
