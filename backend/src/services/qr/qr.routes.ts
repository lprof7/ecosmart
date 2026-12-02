import { Router } from "express";
import { asyncHandler } from "../../shared/middleware/errorHandler.js";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { requireRole } from "../../shared/middleware/requireRole.js";
import { Errors } from "../../shared/errors/AppError.js";
import { qrService } from "./qr.service.js";

export const qrRouter = Router();

qrRouter.get(
  "/producer/qr/:batchId",
  authenticate,
  requireRole("producer"),
  asyncHandler(async (req, res) => {
    const qr = await qrService.getByBatchId(req.params.batchId as string, req.user!.producerId!);
    if (!qr) throw Errors.notFound("errors.qr_not_found");
    res.json({ qrId: qr.qrId, qrUrl: qr.qrUrl, active: qr.active });
  })
);
