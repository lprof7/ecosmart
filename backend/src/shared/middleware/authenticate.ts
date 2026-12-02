import type { NextFunction, Request, Response } from "express";
import { adminAuth, db } from "../../config/firebase.js";
import { Errors } from "../errors/AppError.js";
import type { Role } from "../types/domain.js";

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      return next(Errors.unauthorized());
    }

    const token = header.slice("Bearer ".length).trim();
    if (!token) {
      return next(Errors.unauthorized());
    }

    const decoded = await adminAuth.verifyIdToken(token);
    let role = decoded.role as Role | undefined;
    let producerId = decoded.producerId as string | undefined;

    if (!role) {
      const userDoc = await db.collection("users").doc(decoded.uid).get();
      if (userDoc.exists) {
        const data = userDoc.data();
        role = data?.role as Role | undefined;
        producerId = data?.producerId as string | undefined;
      }
    }

    if (role !== "admin" && role !== "producer") {
      return next(Errors.forbidden("errors.role_not_assigned"));
    }

    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      role,
      producerId
    };
    next();
  } catch {
    next(Errors.unauthorized());
  }
}
