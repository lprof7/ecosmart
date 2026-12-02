import { z } from "zod";

export const createProducerSchema = z.object({
  companyName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  password: z.string().min(8).max(72).optional(),
  phone: z.string().trim().max(30).default(""),
  address: z.string().trim().max(250).default(""),
  wilaya: z.string().trim().min(2).max(80).default("الجزائر"),
  plan: z.string().trim().min(2).max(50).default("standard"),
  monthlyPriceDzd: z.coerce.number().min(0).default(15000)
});

export const adminUpdateProducerSchema = z.object({
  companyName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(250).optional(),
  wilaya: z.string().trim().min(2).max(80).optional(),
  partnerProducers: z.array(z.string().trim().min(1).max(120)).max(20).optional()
});

export const updateProducerProfileSchema = z.object({
  companyName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(250).optional(),
  wilaya: z.string().trim().min(2).max(80).optional(),
  partnerProducers: z.array(z.string().trim().min(1).max(120)).max(20).optional(),
  logo: z
    .object({
      url: z.string().url(),
      fileId: z.string().min(1)
    })
    .nullable()
    .optional()
});

export const updateProducerSettingsSchema = z.object({
  alertThreshold: z.coerce.number().min(1).max(50).optional(),
  manualReportWeight: z.coerce.number().min(0.1).max(1).optional(),
  expiryAlertDays: z.coerce.number().int().min(1).max(30).optional(),
  channels: z
    .object({
      inapp: z.boolean(),
      push: z.boolean(),
      email: z.boolean()
    })
    .optional()
});

export type CreateProducerInput = z.infer<typeof createProducerSchema>;
export type AdminUpdateProducerInput = z.infer<typeof adminUpdateProducerSchema>;
export type UpdateProducerProfileInput = z.infer<typeof updateProducerProfileSchema>;
export type UpdateProducerSettingsInput = z.infer<typeof updateProducerSettingsSchema>;
