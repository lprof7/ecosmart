import { z } from "zod";

export const submitScanSchema = z.object({
  status: z.enum(["green", "yellow", "red"]),
  source: z.enum(["auto", "manual"]),
  confidence: z.coerce.number().min(0).max(1).optional(),
  deviceId: z.string().trim().min(6).max(128),
  photoUrl: z.string().url().optional(),
  photoFileId: z.string().trim().min(1).max(128).optional()
});

export type SubmitScanInput = z.infer<typeof submitScanSchema>;
