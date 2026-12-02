import { z } from "zod";

export const updateAlertSchema = z
  .object({
    status: z.enum(["acknowledged", "resolved"]),
    actionTaken: z
      .enum([
        "withdrawn",
        "price_reduced",
        "checked_transport",
        "checked_storage",
        "false_alarm",
        "other"
      ])
      .optional()
  })
  .refine(
    (data) => data.status !== "resolved" || Boolean(data.actionTaken),
    "actionTaken is required when resolving an alert"
  );

export type UpdateAlertInput = z.infer<typeof updateAlertSchema>;
