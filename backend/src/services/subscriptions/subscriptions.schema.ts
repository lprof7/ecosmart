import { z } from "zod";

export const updateSubscriptionSchema = z.object({
  plan: z.string().trim().min(2).max(50).optional(),
  status: z.enum(["active", "past_due", "suspended"]).optional(),
  monthlyPriceDzd: z.coerce.number().min(0).optional(),
  currentPeriodEnd: z.string().datetime().optional()
});

export const recordPaymentSchema = z.object({
  producerId: z.string().trim().min(1),
  amountDzd: z.coerce.number().positive(),
  periodMonth: z.string().regex(/^\d{4}-\d{2}$/, "Expected YYYY-MM"),
  note: z.string().trim().max(300).optional()
});

export type UpdateSubscriptionInput = z.infer<typeof updateSubscriptionSchema>;
export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;
