import { Router } from "express";
import { asyncHandler } from "../../shared/middleware/errorHandler.js";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { requireRole } from "../../shared/middleware/requireRole.js";
import { auditController } from "./audit.controller.js";

export const auditRouter = Router();

auditRouter.get(
  "/admin/audit-logs",
  authenticate,
  requireRole("admin"),
  asyncHandler((req, res) => auditController.list(req, res))
);
