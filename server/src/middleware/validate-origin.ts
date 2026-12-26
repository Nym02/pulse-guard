import type { Request, RequestHandler } from "express";

export function isTrustedOrigin(req: Request): boolean {
  const allowedOrigin = process.env.FRONTEND_ORIGIN
    || (process.env.NODE_ENV === "production" ? undefined : "http://localhost:3000");
  return Boolean(allowedOrigin && req.get("Origin") === allowedOrigin);
}

// Reject browser requests from untrusted origins; non-browser API clients can omit Origin.
export const validateBrowserOrigin: RequestHandler = (req, res, next) => {
  if (req.get("Origin") && !isTrustedOrigin(req)) {
    return res.status(403).json({ error: "Invalid request origin" });
  }
  return next();
};
