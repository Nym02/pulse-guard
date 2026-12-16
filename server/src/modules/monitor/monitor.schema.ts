import { z } from "zod";

export const createMonitorSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
  url: z.string().trim().pipe(
    z.url().refine(
      (value) => ["http:", "https:"].includes(new URL(value).protocol),
      { error: "URL must use HTTP or HTTPS" },
    ),
  ),
});

export const updateMonitorSchema = createMonitorSchema.partial().refine(
  (input) => input.name !== undefined || input.url !== undefined,
  { error: "Provide a name or URL to update" },
);
