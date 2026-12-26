import { prisma } from "../../lib/prisma.js";
import { checkUrl } from "./check-url.js";
import { MAX_AUTOMATIC_CHECKS } from "./monitor.limits.js";
export async function claimAutomaticCheck(monitorId) {
    // Reserve before sending HTTP so concurrent jobs and retries share one hard limit.
    const [monitor] = await prisma.monitor.updateManyAndReturn({
        where: { id: monitorId, automaticChecksUsed: { lt: MAX_AUTOMATIC_CHECKS } },
        data: { automaticChecksUsed: { increment: 1 } },
        select: { id: true, url: true },
    });
    return monitor;
}
export async function runMonitorCheck(monitor) {
    const result = await checkUrl(monitor.url);
    const checkedAt = new Date();
    const [updatedMonitor, savedResult] = await prisma.$transaction([
        prisma.monitor.update({
            where: { id: monitor.id },
            data: {
                lastStatus: result.success ? "UP" : "DOWN",
                checkedAt,
            },
        }),
        prisma.checkResult.create({
            data: {
                monitorId: monitor.id,
                success: result.success,
                statusCode: result.statusCode,
                latencyMs: result.latencyMs,
                checkedAt,
            },
        }),
    ]);
    return { monitor: updatedMonitor, checkResult: savedResult };
}
