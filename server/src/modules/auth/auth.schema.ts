import { z } from "zod";

function requiredText(label: string) {
  const emptyMessage = `${label} cannot be empty`;

  return z.string({
    error: ({ input }) => input == null ? emptyMessage : `${label} must be text`,
  }).refine((value) => value.trim().length > 0, { error: emptyMessage });
}

export const registerSchema = z.strictObject({
  name: requiredText("Username").pipe(z.string().trim().min(2).max(100)),
  email: requiredText("Email").pipe(z.string().trim().toLowerCase().pipe(z.email().max(254))),
  password: requiredText("Password").pipe(z.string().min(6).max(128)),
});


export const loginSchema = z.strictObject({
  email: requiredText("Email").pipe(z.string().trim().toLowerCase().pipe(z.email().max(254))),
  password: requiredText("Password").pipe(z.string().min(6).max(128)),
})

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
