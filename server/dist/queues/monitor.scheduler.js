import { prisma } from "../lib/prisma.js";
import { monitorQueue } from "./monitor.queue.js";
import { MAX_AUTOMATIC_CHECKS } from "../modules/monitor/monitor.limits.js";
const schedulePrefix = "monitor-";
// PostgreSQL is the source of truth. Reconcile after restart or Redis downtime.
export async function reconcileMonitorSchedules() {
    const monitors = await prisma.monitor.findMany({
        where: { automaticChecksUsed: { lt: MAX_AUTOMATIC_CHECKS } },
        select: { id: true, intervalSeconds: true },
    });
    const expectedIds = new Set(monitors.map((monitor) => schedulePrefix + monitor.id));
    const existing = await monitorQueue.getJobSchedulers(0, -1);
    const schedules = new Map(existing.map((schedule) => [schedule.key, schedule]));
    for (const monitor of monitors) {
        const id = schedulePrefix + monitor.id;
        const intervalMs = monitor.intervalSeconds * 1000;
        if (schedules.get(id)?.every === intervalMs)
            continue;
        await monitorQueue.upsertJobScheduler(id, { every: intervalMs }, {
            name: "check-monitor",
            data: { monitorId: monitor.id },
            opts: { attempts: 2, backoff: { type: "fixed", delay: 5000 }, removeOnComplete: 100, removeOnFail: 100 },
        });
    }
    for (const schedule of existing) {
        if (schedule.key.startsWith(schedulePrefix) && !expectedIds.has(schedule.key)) {
            await monitorQueue.removeJobScheduler(schedule.key);
        }
    }
    return monitors.length;
}
