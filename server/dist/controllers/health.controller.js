import { prisma } from "../lib/prisma.js";
export const live = (_req, res) => {
    res.json({ status: "UP" });
};
export const ready = async (_req, res) => {
    try {
        await prisma.$queryRaw `SELECT 1`;
        res.json({ status: "ready" });
    }
    catch {
        res.status(503).json({ status: "not ready" });
    }
};
