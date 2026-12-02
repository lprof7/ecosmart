import { z } from "zod";

const destinationSchema = z.object({
  wilaya: z.string().trim().min(1).max(80),
  pointOfSale: z.string().trim().max(120).optional()
});

export const createBatchSchema = z.object({
  productId: z.string().trim().min(1),
  lotNumber: z.string().trim().min(2).max(60),
  productionDate: z.string().min(8),
  expiryDate: z.string().min(8),
  quantityProduced: z.coerce.number().int().min(1),
  quantityInStock: z.coerce.number().int().min(0).optional(),
  destination: z.array(destinationSchema).default([]),
  indicatorType: z.string().trim().default("natural_ph_humidity")
});

export const updateBatchSchema = z.object({
  lotNumber: z.string().trim().min(2).max(60).optional(),
  productionDate: z.string().min(8).optional(),
  expiryDate: z.string().min(8).optional(),
  quantityProduced: z.coerce.number().int().min(0).optional(),
  quantityInStock: z.coerce.number().int().min(0).optional(),
  destination: z.array(destinationSchema).optional(),
  status: z.enum(["active", "watch", "critical", "recalled", "expired"]).optional()
});

export type CreateBatchInput = z.infer<typeof createBatchSchema>;
export type UpdateBatchInput = z.infer<typeof updateBatchSchema>;
