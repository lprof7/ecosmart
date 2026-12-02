import { Router } from "express";
import { asyncHandler } from "../../shared/middleware/errorHandler.js";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { requireRole } from "../../shared/middleware/requireRole.js";
import { analyticsService } from "./analytics.service.js";

export const analyticsRouter = Router();

const getDays = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 && n <= 90 ? n : 30;
};

analyticsRouter.get(
  "/producer/analytics/overview",
  authenticate,
  requireRole("producer"),
  asyncHandler(async (req, res) => {
    res.json(await analyticsService.producerOverview(req.user!.producerId!, getDays(req.query.days)));
  })
);

analyticsRouter.get(
  "/producer/analytics/products",
  authenticate,
  requireRole("producer"),
  asyncHandler(async (req, res) => {
    const items = await analyticsService.producerProducts(
      req.user!.producerId!,
      getDays(req.query.days)
    );
    res.json({ items });
  })
);

analyticsRouter.get(
  "/producer/analytics/regions",
  authenticate,
  requireRole("producer"),
  asyncHandler(async (req, res) => {
    const items = await analyticsService.producerRegions(
      req.user!.producerId!,
      getDays(req.query.days)
    );
    res.json({ items });
  })
);

analyticsRouter.get(
  "/producer/analytics/trust",
  authenticate,
  requireRole("producer"),
  asyncHandler(async (req, res) => {
    res.json(await analyticsService.producerTrust(req.user!.producerId!, getDays(req.query.days)));
  })
);

analyticsRouter.get(
  "/producer/analytics/timeline",
  authenticate,
  requireRole("producer"),
  asyncHandler(async (req, res) => {
    const items = await analyticsService.producerTimeline(
      req.user!.producerId!,
      getDays(req.query.days)
    );
    res.json({ items });
  })
);

analyticsRouter.get(
  "/admin/stats",
  authenticate,
  requireRole("admin"),
  asyncHandler(async (_req, res) => {
    res.json(await analyticsService.adminPlatformStats());
  })
);
