import { Router } from "express";
import { getMe, login, logout, register } from "../controllers/auth.controller.js";
import { requireAuth } from "../middleware/require-auth.js";
import { validateBrowserOrigin } from "../middleware/validate-origin.js";

export const authRouter = Router();

authRouter.post("/register", register);
authRouter.post("/login", validateBrowserOrigin, login);
authRouter.post("/logout", validateBrowserOrigin, logout);
authRouter.get("/me", requireAuth, getMe);
