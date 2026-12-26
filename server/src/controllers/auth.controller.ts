import type { RequestHandler } from "express";
import { loginSchema, registerSchema } from "../modules/auth/auth.schema.js";
import { registerUser, verifyLogin } from "../modules/auth/auth.service.js";
import { loginAccessToken } from "../lib/jwt.js";
import { prisma } from "../lib/prisma.js";
import { AUTH_COOKIE_NAME, authCookieMaxAge, authCookieOptions } from "../lib/auth-cookie.js";

export const register: RequestHandler = async (req, res) => {
  const input = registerSchema.parse(req.body ?? {});
  const user = await registerUser(input);
  res.status(201).json({ data: user });
};


export const login: RequestHandler = async (req, res) => {
  const input = loginSchema.parse(req.body ?? {});
  const user = await verifyLogin(input);

  if(!user) {
    res.status(401).json({error: 'Invalid email or password'});
    return;
  }

  const accessToken = loginAccessToken(user.id);

  res.cookie(AUTH_COOKIE_NAME, accessToken, { ...authCookieOptions, maxAge: authCookieMaxAge });
  res.set("Cache-Control", "no-store");
  res.status(200).json({ data: { user } });
}

export const logout: RequestHandler = (_req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, authCookieOptions);
  res.set("Cache-Control", "no-store");
  return res.status(204).send();
};

export const getMe: RequestHandler = async (_req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: res.locals.userId },
    select: { id: true, name: true, email: true, createdAt: true },
  });

  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }

  res.set("Cache-Control", "no-store");
  return res.status(200).json({ data: user });
};
