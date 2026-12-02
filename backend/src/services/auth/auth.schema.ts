import { z } from "zod";

export const updateMeSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  locale: z.enum(["ar", "fr", "en"]).optional(),
  fcmToken: z.string().trim().min(10).max(500).optional()
});

export type UpdateMeInput = z.infer<typeof updateMeSchema>;
