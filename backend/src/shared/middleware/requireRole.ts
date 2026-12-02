import type { NextFunction, Request, Response } from "express";
import { Errors } from "../errors/AppError.js";
import type { Role } from "../types/domain.js";

export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(Errors.unauthorized());
    }
    if (!roles.includes(req.user.role)) {
      return next(Errors.forbidden());
    }
    if (req.user.role === "producer" && !req.user.producerId) {
      return next(Errors.forbidden("errors.missing_producer_scope"));
    }
    next();
  };
}
