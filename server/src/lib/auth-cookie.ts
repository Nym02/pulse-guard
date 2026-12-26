import type { CookieOptions } from "express";
import { ACCESS_TOKEN_TTL_SECONDS } from "./jwt.js";

export const AUTH_COOKIE_NAME = "pulseguard_access";

const sameSite = process.env.COOKIE_SAME_SITE || "lax";
if (sameSite !== "lax" && sameSite !== "strict" && sameSite !== "none") {
  throw new Error("COOKIE_SAME_SITE must be lax, strict, or none");
}
if (sameSite === "none" && process.env.NODE_ENV !== "production") {
  throw new Error("COOKIE_SAME_SITE=none requires production HTTPS");
}

export const authCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite,
  path: "/",
};

export const authCookieMaxAge = ACCESS_TOKEN_TTL_SECONDS * 1000;

export function readAuthCookie(header: string | undefined): string | undefined {
  if (!header) return undefined;
  const matches = header.split(";").map((part) => part.trim()).filter((part) => part.startsWith(`${AUTH_COOKIE_NAME}=`));
  if (matches.length !== 1) return undefined;
  return matches[0]?.slice(AUTH_COOKIE_NAME.length + 1);
}
