import { z } from "zod";

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid id");

export const createBookingSchema = z.object({
  skillId: objectId,
  mode: z.enum(["online", "offline"]),
  scheduledAt: z.coerce.date().refine((d) => d.getTime() > Date.now(), {
    message: "scheduledAt must be in the future",
  }),
  durationMinutes: z.number().int().min(15).max(480).default(60),
  location: z
    .object({
      lng: z.number().min(-180).max(180),
      lat: z.number().min(-90).max(90),
      label: z.string().trim().max(200).optional(),
    })
    .optional(),
});

export const updateBookingStatusSchema = z.object({
  status: z.enum(["confirmed", "completed", "cancelled"]),
  cancelReason: z.string().trim().max(300).optional(),
});

export const listBookingsQuerySchema = z.object({
  status: z.enum(["pending", "confirmed", "completed", "cancelled", "expired"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const availabilityQuerySchema = z
  .object({
    skillId: objectId.optional(),
    mentorId: objectId.optional(),
    from: z.coerce.date(),
    to: z.coerce.date(),
  })
  .refine((d) => Boolean(d.skillId || d.mentorId), {
    message: "skillId or mentorId is required",
  })
  .refine((d) => d.to.getTime() > d.from.getTime(), {
    message: "to must be after from",
  });

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type UpdateBookingStatusInput = z.infer<typeof updateBookingStatusSchema>;
export type ListBookingsQuery = z.infer<typeof listBookingsQuerySchema>;
export type AvailabilityQuery = z.infer<typeof availabilityQuerySchema>;
