import { z } from "zod";
import { normalizeIndianPhone } from "./booking-rules";

export const createReservationSchema = z.object({
  tableId: z.coerce.number().int().positive(),
  guestName: z.string().trim().min(2, "Please enter your full name.").max(80),
  guestPhone: z
    .string()
    .trim()
    .transform((val, ctx) => {
      const norm = normalizeIndianPhone(val);
      if (!norm) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Enter a valid 10-digit Indian mobile number.",
        });
        return z.NEVER;
      }
      return norm;
    }),
  partySize: z.coerce.number().int().min(1).max(30),
  startAt: z.string().datetime({ offset: true }).or(z.string().min(16)),
  durationMin: z.coerce
    .number()
    .int()
    .refine((v) => [30, 60, 90, 120, 180, 240, 360, 480, 720, 1440].includes(v), {
      message: "Choose a valid duration between 30 minutes and 24 hours.",
    })
    .optional(),
  kidsMildOption: z.boolean().optional().default(false),
  celebrationSetup: z.boolean().optional().default(false),
  notes: z.string().trim().max(300).optional().default(""),
  website: z.string().max(0).optional().default(""), // honeypot field
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(6).max(128),
});

export const adminReservationPatchSchema = z.object({
  status: z.enum(["PENDING", "CONFIRMED", "SEATED", "COMPLETED", "CANCELLED", "NO_SHOW"]).optional(),
  tableId: z.coerce.number().int().positive().optional(),
  note: z.string().trim().max(240).optional(),
});

export const adminTablePatchSchema = z.object({
  label: z.string().trim().min(2).max(40).optional(),
  zone: z.string().trim().min(2, "Zone name must be at least 2 characters.").max(40, "Zone name is too long.").optional(),
  capacity: z.coerce.number().int().min(2).max(24).optional(),
  isActive: z.boolean().optional(),
  manualStatus: z.enum(["OPEN", "HOLD", "CLEANING"]).optional(),
});

export const adminTableCreateSchema = z.object({
  code: z.string().trim().min(2).max(10).toUpperCase(),
  label: z.string().trim().min(2).max(40),
  zone: z.string().trim().min(2, "Zone name must be at least 2 characters.").max(40, "Zone name is too long."),
  capacity: z.coerce.number().int().min(2).max(24),
});

export const adminCategoryCreateSchema = z.object({
  name: z.string().trim().min(2, "Category name must be at least 2 characters.").max(60, "Category name is too long."),
  marathiName: z.string().trim().max(60, "Marathi name is too long.").optional().default(""),
});

export const adminMenuCreateSchema = z.object({
  categoryId: z.coerce.number().int().positive(),
  name: z.string().trim().min(2).max(80),
  marathiName: z.string().trim().max(80).optional().default(""),
  description: z.string().trim().max(260).optional().default(""),
  priceInr: z.coerce.number().int().min(10).max(10000),
  dietType: z.enum(["veg", "nonveg"]),
  spiceLevel: z.coerce.number().int().min(0).max(3).default(1),
  isSignature: z.boolean().optional().default(false),
  isAvailable: z.boolean().optional().default(true),
});

export const adminMenuPatchSchema = adminMenuCreateSchema.partial();

export const adminSettingsPatchSchema = z.object({
  ownerName: z.string().trim().min(2).max(80).optional(),
  phoneDisplay: z.string().trim().min(7).max(24).optional(),
  phoneTel: z.string().trim().min(7).max(20).optional(),
  whatsappNumber: z.string().trim().regex(/^\d{10,15}$/).optional(),
  addressLine1: z.string().trim().min(3).max(140).optional(),
  addressLine2: z.string().trim().min(3).max(140).optional(),
  hoursDisplay: z.string().trim().min(3).max(80).optional(),
  homeDeliveryNote: z.string().trim().max(180).optional(),
  logoUrl: z.string().trim().max(200).optional(),
  googleMapsUrl: z.string().trim().url().optional(),
  googleReviewUrl: z.string().trim().url().optional(),
  isSamplePricing: z.boolean().optional(),
  maxAdvanceHours: z.coerce.number().int().min(2).max(72).optional(),
  slotDurationMin: z.coerce.number().int().min(30).max(1440).optional(),
  gracePeriodMin: z.coerce.number().int().min(10).max(60).optional(),
});
