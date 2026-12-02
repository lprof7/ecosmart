import type { Request, Response } from "express";
import { authService } from "./auth.service.js";
import type { UpdateMeInput } from "./auth.schema.js";

export class AuthController {
  async me(req: Request, res: Response): Promise<void> {
    const data = await authService.getMe(req.user!);
    res.json(data);
  }

  async updateMe(req: Request, res: Response): Promise<void> {
    const data = await authService.updateMe(req.user!, req.body as UpdateMeInput);
    res.json(data);
  }
}

export const authController = new AuthController();
