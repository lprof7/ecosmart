import { Router } from "express";
import { asyncHandler } from "../../shared/middleware/errorHandler.js";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { requireRole } from "../../shared/middleware/requireRole.js";
import { requireActiveSubscription } from "../../shared/middleware/requireActiveSubscription.js";
import { validate } from "../../shared/middleware/validate.js";
import {
  addShipmentStepSchema,
  createShipmentSchema,
  logisticsService,
  updateShipmentSchema
} from "./logistics.service.js";

export const logisticsRouter = Router();

logisticsRouter.get(
  "/producer/shipments",
  authenticate,
  requireRole("producer"),
  asyncHandler(async (req, res) => {
    const items = await logisticsService.list(req.user!.producerId!);
    res.json({ items });
  })
);

logisticsRouter.post(
  "/producer/shipments",
  authenticate,
  requireRole("producer"),
  requireActiveSubscription,
  validate({ body: createShipmentSchema }),
  asyncHandler(async (req, res) => {
    const shipment = await logisticsService.create(req.user!.producerId!, req.body);
    res.status(201).json({ shipment });
  })
);

logisticsRouter.patch(
  "/producer/shipments/:id",
  authenticate,
  requireRole("producer"),
  requireActiveSubscription,
  validate({ body: updateShipmentSchema }),
  asyncHandler(async (req, res) => {
    const shipment = await logisticsService.update(
      req.params.id as string,
      req.user!.producerId!,
      req.body
    );
    res.json({ shipment });
  })
);

logisticsRouter.post(
  "/producer/shipments/:id/steps",
  authenticate,
  requireRole("producer"),
  requireActiveSubscription,
  validate({ body: addShipmentStepSchema }),
  asyncHandler(async (req, res) => {
    const shipment = await logisticsService.addStep(
      req.params.id as string,
      req.user!.producerId!,
      req.body
    );
    res.json({ shipment });
  })
);
