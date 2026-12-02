import { Router } from "express";
import { asyncHandler } from "../../shared/middleware/errorHandler.js";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { requireRole } from "../../shared/middleware/requireRole.js";
import { notificationsController } from "./notifications.controller.js";

export const notificationsRouter = Router();

notificationsRouter.get(
  "/producer/notifications",
  authenticate,
  requireRole("producer"),
  asyncHandler((req, res) => notificationsController.list(req, res))
);

notificationsRouter.patch(
  "/producer/notifications/:id/read",
  authenticate,
  requireRole("producer"),
  asyncHandler((req, res) => notificationsController.markRead(req, res))
);
