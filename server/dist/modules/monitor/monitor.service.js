import { prisma } from "../../lib/prisma.js";
import { checkUrl } from "./check-url.js";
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
