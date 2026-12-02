import { z } from "zod";

// :id path param -> must be a positive integer
export const idParamSchema = z.object({
  id: z
    .string()
    .regex(/^[1-9]\d*$/, "Invalid id: must be a positive integer"),
});
