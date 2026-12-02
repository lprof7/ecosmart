import type { NextFunction, Request, Response } from "express";
import { db } from "../../config/firebase.js";
import { Errors } from "../errors/AppError.js";

export async function requireActiveSubscription(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user || req.user.role === "admin") {
      return next();
    }
    const producerId = req.user.producerId;
    if (!producerId) {
      return next(Errors.forbidden());
    }
    const snap = await db.collection("producers").doc(producerId).get();
    if (!snap.exists) {
      return next(Errors.notFound("errors.producer_not_found"));
    }
    const data = snap.data();
    const subStatus = data?.subscription?.status;
    const accStatus = data?.status;
    if (subStatus === "suspended" || accStatus === "suspended") {
      return next(Errors.subscriptionInactive());
    }
    next();
  } catch (err) {
    next(err);
  }
}
