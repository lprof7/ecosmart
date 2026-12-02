import { z } from "zod";

const localizedTextSchema = z.object({
  ar: z.string().trim().default(""),
  fr: z.string().trim().default(""),
  en: z.string().trim().default("")
});

const localizedListSchema = z.object({
  ar: z.array(z.string().trim().min(1)).default([]),
  fr: z.array(z.string().trim().min(1)).default([]),
  en: z.array(z.string().trim().min(1)).default([])
});

const nutritionSchema = z.object({
  perHundred: z.object({
    kcal: z.coerce.number().min(0).default(0),
    fat: z.coerce.number().min(0).default(0),
    sat: z.coerce.number().min(0).default(0),
    carbs: z.coerce.number().min(0).default(0),
    sugar: z.coerce.number().min(0).default(0),
    protein: z.coerce.number().min(0).default(0),
    salt: z.coerce.number().min(0).default(0)
  })
});

export const createProductSchema = z.object({
  name: localizedTextSchema.refine(
    (v) => Boolean(v.ar || v.fr || v.en),
    "At least one localized product name is required"
  ),
  story: localizedTextSchema.default({ ar: "", fr: "", en: "" }),
  ingredients: localizedListSchema.default({ ar: [], fr: [], en: [] }),
  allergens: z.array(z.string().trim().min(1)).default([]),
  nutrition: nutritionSchema.default({
    perHundred: { kcal: 0, fat: 0, sat: 0, carbs: 0, sugar: 0, protein: 0, salt: 0 }
  }),
  storageAdvice: localizedTextSchema.default({ ar: "", fr: "", en: "" }),
  usageTips: localizedTextSchema.default({ ar: "", fr: "", en: "" }),
  certifications: z
    .array(z.object({ name: z.string().trim().min(1), issuer: z.string().trim().optional() }))
    .default([]),
  origin: z
    .object({
      wilaya: z.string().trim().default(""),
      description: z.string().trim().default("")
    })
    .default({ wilaya: "", description: "" }),
  storageLimits: z
    .object({
      minTempC: z.coerce.number().optional(),
      maxTempC: z.coerce.number().optional(),
      maxHumidityPct: z.coerce.number().optional()
    })
    .optional(),
  images: z
    .array(z.object({ url: z.string().url(), fileId: z.string().min(1) }))
    .max(5)
    .default([])
});

export const updateProductSchema = createProductSchema.partial();

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
