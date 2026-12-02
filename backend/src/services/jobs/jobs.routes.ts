import { Router } from "express";
import { asyncHandler } from "../../shared/middleware/errorHandler.js";
import { jobSecret } from "../../shared/middleware/jobSecret.js";
import { jobsService } from "./jobs.service.js";

export const jobsRouter = Router();

jobsRouter.post(
  "/internal/jobs/expiry-check",
  jobSecret,
  asyncHandler(async (_req, res) => {
    const result = await jobsService.runExpiryCheck();
    res.json(result);
  })
);

jobsRouter.post(
  "/internal/jobs/subscription-check",
  jobSecret,
  asyncHandler(async (_req, res) => {
    const result = await jobsService.runSubscriptionCheck();
    res.json(result);
  })
);
