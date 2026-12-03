import { z } from "zod";

const requiredText = (field: string, max?: number) => {
  let schema = z.string({ error: `${field} is required` }).trim().min(1, `${field} is required`);
  if (max) schema = schema.max(max, `${field} must be at most ${max} characters`);
  return schema;
};

export const createEventSchema = z.object({
  title: requiredText("Title", 255),
  description: requiredText("Description"),
  category: requiredText("Category", 50),
  date: z
    .string({ error: "Date is required" })
    .refine((value) => !Number.isNaN(Date.parse(value)), "Date must be a valid date-time"),
  location: requiredText("Location", 255),
  total_seats: z
    .number({ error: "Total seats must be a number" })
    .int("Total seats must be an integer")
    .positive("Total seats must be greater than 0"),
  price: z
    .number({ error: "Price must be a number" })
    .min(0, "Price must be 0 or greater"),
});

export const searchEventQuerySchema = z.object({
  search: z.string({ error: "Search must be a single string" }).optional(),
});

export type CreateEventPayload = z.infer<typeof createEventSchema>;

export const updateEventSchema = createEventSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required to update",
  });

export type UpdateEventPayload = z.infer<typeof updateEventSchema>;
