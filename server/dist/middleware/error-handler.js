import { z, ZodError } from "zod";
import { Prisma } from "../generated/prisma/client.js";
const userEmailConflict = z.object({
    driverAdapterError: z.object({
        cause: z.object({
            constraint: z.object({ index: z.literal("users_email_key") }),
        }),
    }),
});
export const errorHandler = (error, _req, res, next) => {
    if (res.headersSent) {
        next(error);
        return;
    }
    if (error instanceof ZodError) {
        res.status(400).json({
            error: "Invalid request data",
            details: error.issues.map((issue) => ({
                field: issue.path.map(String).join(".") || "body",
                message: issue.message,
            })),
        });
        return;
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        if (userEmailConflict.safeParse(error.meta).success) {
            res.status(409).json({ error: "An account with that email already exists", field: "email" });
            return;
        }
        res.status(409).json({ error: "A unique value already exists" });
        return;
    }
    if (error instanceof Error && "type" in error) {
        if (error.type === "entity.parse.failed") {
            res.status(400).json({ error: "Invalid JSON" });
            return;
        }
        if (error.type === "entity.too.large") {
            res.status(413).json({ error: "Request body is too large" });
            return;
        }
    }
    res.status(500).json({ error: "Something went wrong" });
};
