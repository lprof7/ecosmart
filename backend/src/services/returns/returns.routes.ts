import { Router } from "express";
import { asyncHandler } from "../../shared/middleware/errorHandler.js";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { requireRole } from "../../shared/middleware/requireRole.js";
import { requireActiveSubscription } from "../../shared/middleware/requireActiveSubscription.js";
import { validate } from "../../shared/middleware/validate.js";
import { createReturnSchema, returnsService } from "./returns.service.js";

export const returnsRouter = Router();

returnsRouter.get(
  "/producer/returns",
  authenticate,
  requireRole("producer"),
  asyncHandler(async (req, res) => {
    const items = await returnsService.list(req.user!.producerId!);
    res.json({ items });
  })
);

returnsRouter.post(
  "/producer/returns",
  authenticate,
  requireRole("producer"),
  requireActiveSubscription,
  validate({ body: createReturnSchema }),
  asyncHandler(async (req, res) => {
    const record = await returnsService.create(req.user!.producerId!, req.body);
    res.status(201).json({ returnRecord: record });
  })
);
