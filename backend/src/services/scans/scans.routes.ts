import { Router } from "express";
import { asyncHandler } from "../../shared/middleware/errorHandler.js";
import { publicRateLimit, scanSubmitRateLimit } from "../../shared/middleware/rateLimit.js";
import { validate } from "../../shared/middleware/validate.js";
import { scansController } from "./scans.controller.js";
import { submitScanSchema } from "./scans.schema.js";

export const scansRouter = Router();

scansRouter.get(
  "/public/q/:qrId",
  publicRateLimit,
  asyncHandler((req, res) => scansController.getPublicQr(req, res))
);

scansRouter.post(
  "/public/q/:qrId/scans",
  scanSubmitRateLimit,
  validate({ body: submitScanSchema }),
  asyncHandler((req, res) => scansController.submitScan(req, res))
);
