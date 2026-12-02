import { Router } from "express";
import { asyncHandler } from "../../shared/middleware/errorHandler.js";
import { authenticate } from "../../shared/middleware/authenticate.js";
import { validate } from "../../shared/middleware/validate.js";
import { authController } from "./auth.controller.js";
import { updateMeSchema } from "./auth.schema.js";

export const authRouter = Router();

authRouter.get(
  "/me",
  authenticate,
  asyncHandler((req, res) => authController.me(req, res))
);

authRouter.patch(
  "/me",
  authenticate,
  validate({ body: updateMeSchema }),
  asyncHandler((req, res) => authController.updateMe(req, res))
);
