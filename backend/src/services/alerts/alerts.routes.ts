import { Router } from "express";
import { asyncHandler } from "../../shared/middleware/errorHandler.js";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { requireRole } from "../../shared/middleware/requireRole.js";
import { requireActiveSubscription } from "../../shared/middleware/requireActiveSubscription.js";
import { validate } from "../../shared/middleware/validate.js";
import { alertsController } from "./alerts.controller.js";
import { updateAlertSchema } from "./alerts.schema.js";

export const alertsRouter = Router();

alertsRouter.get(
  "/producer/alerts",
  authenticate,
  requireRole("producer"),
  asyncHandler((req, res) => alertsController.list(req, res))
);

alertsRouter.patch(
  "/producer/alerts/:id",
  authenticate,
  requireRole("producer"),
  requireActiveSubscription,
  validate({ body: updateAlertSchema }),
  asyncHandler((req, res) => alertsController.update(req, res))
);
