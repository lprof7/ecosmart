import { Router } from "express";
import { asyncHandler } from "../../shared/middleware/errorHandler.js";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { requireRole } from "../../shared/middleware/requireRole.js";
import { requireActiveSubscription } from "../../shared/middleware/requireActiveSubscription.js";
import { validate } from "../../shared/middleware/validate.js";
import { producersController } from "./producers.controller.js";
import {
  adminUpdateProducerSchema,
  createProducerSchema,
  updateProducerProfileSchema,
  updateProducerSettingsSchema
} from "./producers.schema.js";

export const producersRouter = Router();

// Admin producer management
producersRouter.get(
  "/admin/producers",
  authenticate,
  requireRole("admin"),
  asyncHandler((req, res) => producersController.list(req, res))
);
producersRouter.post(
  "/admin/producers",
  authenticate,
  requireRole("admin"),
  validate({ body: createProducerSchema }),
  asyncHandler((req, res) => producersController.create(req, res))
);
producersRouter.get(
  "/admin/producers/:id",
  authenticate,
  requireRole("admin"),
  asyncHandler((req, res) => producersController.getById(req, res))
);
producersRouter.patch(
  "/admin/producers/:id",
  authenticate,
  requireRole("admin"),
  validate({ body: adminUpdateProducerSchema }),
  asyncHandler((req, res) => producersController.update(req, res))
);
producersRouter.post(
  "/admin/producers/:id/suspend",
  authenticate,
  requireRole("admin"),
  asyncHandler((req, res) => producersController.suspend(req, res))
);
producersRouter.post(
  "/admin/producers/:id/reactivate",
  authenticate,
  requireRole("admin"),
  asyncHandler((req, res) => producersController.reactivate(req, res))
);
producersRouter.post(
  "/admin/producers/:id/reset-password",
  authenticate,
  requireRole("admin"),
  asyncHandler((req, res) => producersController.resetPassword(req, res))
);

// Producer own profile & settings (profile stays accessible even when suspended)
producersRouter.get(
  "/producer/profile",
  authenticate,
  requireRole("producer"),
  asyncHandler((req, res) => producersController.getOwnProfile(req, res))
);
producersRouter.patch(
  "/producer/profile",
  authenticate,
  requireRole("producer"),
  validate({ body: updateProducerProfileSchema }),
  asyncHandler((req, res) => producersController.updateOwnProfile(req, res))
);
producersRouter.get(
  "/producer/settings",
  authenticate,
  requireRole("producer"),
  asyncHandler((req, res) => producersController.getOwnSettings(req, res))
);
producersRouter.patch(
  "/producer/settings",
  authenticate,
  requireRole("producer"),
  requireActiveSubscription,
  validate({ body: updateProducerSettingsSchema }),
  asyncHandler((req, res) => producersController.updateOwnSettings(req, res))
);
