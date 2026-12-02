import type { NextFunction, Request, Response } from "express";
import { env } from "../../config/env.js";
import { Errors } from "../errors/AppError.js";
import { timingSafeEqualStr } from "../utils/hash.js";

export function jobSecret(req: Request, _res: Response, next: NextFunction): void {
  const headerSecret = req.header("X-Job-Secret") || "";
  if (!headerSecret || !timingSafeEqualStr(headerSecret, env.JOB_SECRET)) {
    return next(Errors.unauthorized("errors.invalid_job_secret"));
  }
  next();
}
