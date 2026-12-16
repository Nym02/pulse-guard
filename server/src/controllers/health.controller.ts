import type { RequestHandler } from "express";
import { prisma } from "../lib/prisma.js";

export const live: RequestHandler = (_req, res) => {
  res.json({ status: "UP" });
};

export const ready: RequestHandler = async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ready" });
  } catch {
    res.status(503).json({ status: "not ready" });
  }
};
