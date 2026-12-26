import { z } from "zod";

const monitorFields = {
  name: z.string().trim().min(1).max(100),
  url: z.string().trim().pipe(
    z.url().refine(
      (value) => ["http:", "https:"].includes(new URL(value).protocol),
      { error: "URL must use HTTP or HTTPS" },
    ),
  ),
};

export const createMonitorSchema = z.strictObject({
  ...monitorFields,
  intervalSeconds: z.number().int().min(30).max(86400).default(60),
});

export const updateMonitorSchema = z.strictObject({
  ...monitorFields,
  intervalSeconds: z.number().int().min(30).max(86400),
}).partial().refine(
  (input) => input.name !== undefined || input.url !== undefined || input.intervalSeconds !== undefined,
  { error: "Provide a name, URL or interval to update" },
);
