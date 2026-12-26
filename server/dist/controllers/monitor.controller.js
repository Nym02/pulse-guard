import { prisma } from "../lib/prisma.js";
import { createMonitorSchema, updateMonitorSchema } from "../modules/monitor/monitor.schema.js";
import { runMonitorCheck } from "../modules/monitor/monitor.service.js";
import { MAX_MONITORS_PER_USER } from "../modules/monitor/monitor.limits.js";
import { notifyScheduleChange } from "../queues/schedule-version.js";
export const createMonitor = async (req, res) => {
    const input = createMonitorSchema.parse(req.body ?? {});
    const userId = res.locals.userId;
    const monitor = await prisma.$transaction(async (tx) => {
        // Serialize concurrent creates for this account before counting its monitors.
        await tx.$queryRaw `SELECT id FROM "users" WHERE id = ${userId} FOR UPDATE`;
        const count = await tx.monitor.count({ where: { userId } });
        if (count >= MAX_MONITORS_PER_USER)
            return null;
        return tx.monitor.create({ data: { ...input, userId } });
    });
    if (!monitor) {
        return res.status(409).json({
            error: "You can have up to 3 monitors. Delete one to add another.",
        });
    }
    await notifyScheduleChange();
    return res.status(201).json({ data: monitor });
};
export const listMonitors = async (_req, res) => {
    const monitors = await prisma.monitor.findMany({
        where: {
            userId: res.locals.userId,
        },
    });
    res.status(200).json({ data: monitors });
};
export const getMonitor = async (req, res) => {
    const monitor = await prisma.monitor.findFirst({
        where: {
            id: String(req.params.id),
            userId: res.locals.userId,
        },
    });
    if (!monitor) {
        return res.status(404).json({ error: "Monitor not found" });
    }
    return res.status(200).json({ data: monitor });
};
export const listCheckResults = async (req, res) => {
    const monitor = await prisma.monitor.findFirst({
        where: {
            id: String(req.params.id),
            userId: res.locals.userId,
        },
    });
    if (!monitor) {
        return res.status(404).json({ error: "Monitor not found" });
    }
    const results = await prisma.checkResult.findMany({
        where: { monitorId: monitor.id },
        orderBy: { checkedAt: "desc" },
        take: 20,
    });
    return res.status(200).json({ data: results });
};
export const updateMonitor = async (req, res) => {
    const input = updateMonitorSchema.parse(req.body ?? {});
    const result = await prisma.monitor.updateMany({
        where: {
            id: String(req.params.id),
            userId: res.locals.userId,
        },
        data: {
            ...input,
            ...(input.url !== undefined
                ? { lastStatus: null, checkedAt: null }
                : {}),
        },
    });
    if (result.count === 0) {
        return res.status(404).json({ error: "Monitor not found" });
    }
    if (input.intervalSeconds !== undefined)
        await notifyScheduleChange();
    return res.status(204).send();
};
export const deleteMonitor = async (req, res) => {
    const monitorId = String(req.params.id);
    const userId = res.locals.userId;
    const deleted = await prisma.$transaction(async (tx) => {
        await tx.checkResult.deleteMany({
            where: { monitorId, monitor: { userId } },
        });
        return tx.monitor.deleteMany({ where: { id: monitorId, userId } });
    });
    if (deleted.count === 0) {
        return res.status(404).json({ error: "Monitor not found" });
    }
    await notifyScheduleChange();
    return res.status(204).send();
};
export const checkMonitor = async (req, res) => {
    const monitor = await prisma.monitor.findFirst({
        where: {
            id: String(req.params.id),
            userId: res.locals.userId,
        },
    });
    if (!monitor) {
        return res.status(404).json({ error: "Monitor not found" });
    }
    const result = await runMonitorCheck(monitor);
    return res.status(200).json({ data: result });
};
