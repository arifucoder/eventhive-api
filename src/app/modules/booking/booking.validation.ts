import { z } from "zod";

export const createBookingSchema = z.object({
  event_id: z
    .number({ error: "Event id must be a number" })
    .int("Event id must be an integer")
    .positive("Event id must be a positive integer"),
  tickets_booked: z
    .number({ error: "Tickets booked must be a number" })
    .int("Tickets booked must be an integer")
    .min(1, "Must be at least 1"),
});

export type CreateBookingPayload = z.infer<typeof createBookingSchema>;
