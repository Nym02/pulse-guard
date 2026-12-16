import {Router} from "express";
import { requireAuth } from "../middleware/require-auth.js";
import { checkMonitor, createMonitor, deleteMonitor, getMonitor, listCheckResults, listMonitors, updateMonitor } from "../controllers/monitor.controller.js";

export const monitorRouter = Router();


monitorRouter.post("/", requireAuth, createMonitor);
monitorRouter.get("/", requireAuth, listMonitors);
monitorRouter.get("/:id", requireAuth, getMonitor);
monitorRouter.get("/:id/checks", requireAuth, listCheckResults);
monitorRouter.patch("/:id", requireAuth, updateMonitor);
monitorRouter.delete("/:id", requireAuth, deleteMonitor);
monitorRouter.post("/:id/check", requireAuth, checkMonitor);
