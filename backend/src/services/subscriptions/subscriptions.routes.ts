import { Router } from "express";
import { asyncHandler } from "../../shared/middleware/errorHandler.js";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { requireRole } from "../../shared/middleware/requireRole.js";
import { validate } from "../../shared/middleware/validate.js";
import { subscriptionsController } from "./subscriptions.controller.js";
import { recordPaymentSchema, updateSubscriptionSchema } from "./subscriptions.schema.js";

export const subscriptionsRouter = Router();

subscriptionsRouter.get(
  "/admin/subscriptions/:producerId",
  authenticate,
  requireRole("admin"),
  asyncHandler((req, res) => subscriptionsController.get(req, res))
);

subscriptionsRouter.put(
  "/admin/subscriptions/:producerId",
  authenticate,
  requireRole("admin"),
  validate({ body: updateSubscriptionSchema }),
  asyncHandler((req, res) => subscriptionsController.update(req, res))
);

subscriptionsRouter.post(
  "/admin/payments",
  authenticate,
  requireRole("admin"),
  validate({ body: recordPaymentSchema }),
  asyncHandler((req, res) => subscriptionsController.recordPayment(req, res))
);

subscriptionsRouter.get(
  "/admin/payments",
  authenticate,
  requireRole("admin"),
  asyncHandler((req, res) => subscriptionsController.listPayments(req, res))
);
