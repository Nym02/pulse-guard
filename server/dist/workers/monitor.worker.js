import { Worker } from "bullmq";
import { z } from "zod";
import { redis } from "../lib/redis.js";
import { prisma } from "../lib/prisma.js";
import { claimAutomaticCheck, runMonitorCheck } from "../modules/monitor/monitor.service.js";
import { monitorQueue } from "../queues/monitor.queue.js";
import { reconcileMonitorSchedules } from "../queues/monitor.scheduler.js";
import { scheduleVersionKey } from "../queues/schedule-version.js";
const concurrency = z.coerce.number().int().min(1).max(50).default(3)
    .parse(process.env.MONITOR_WORKER_CONCURRENCY);
const jobDataSchema = z.object({ monitorId: z.string().min(1) });
const worker = new Worker("monitor-checks", async (job) => {
    const { monitorId } = jobDataSchema.parse(job.data);
    const monitor = await claimAutomaticCheck(monitorId);
    if (!monitor) {
        console.log(`Monitor ${monitorId} deleted or automatic limit reached; skipping job ${job.id}`);
        return;
    }
    await runMonitorCheck(monitor);
}, { connection: redis, concurrency });
worker.on("completed", (job) => console.log(`Job ${job.id} completed`));
worker.on("failed", (job, error) => console.error(`Job ${job?.id ?? "unknown"} failed:`, error.message));
worker.on("error", (error) => console.error("Monitor worker error:", error.message));
monitorQueue.on("error", (error) => console.error("Monitor queue error:", error.message));
console.log(`Monitor worker started with concurrency ${concurrency}`);
let shuttingDown = false;
let reconciliationTimer;
let idleUntil = 0;
let lastVersion = null;
async function reconcile() {
    try {
        const version = await redis.get(scheduleVersionKey);
        if (version === lastVersion && Date.now() < idleUntil)
            return;
        const activeCount = await reconcileMonitorSchedules();
        lastVersion = version;
        // Let PostgreSQL sleep when no monitor has automatic checks left.
        idleUntil = activeCount === 0 ? Date.now() + 60 * 60 * 1000 : 0;
    }
    catch (error) {
        idleUntil = 0;
        console.error("Monitor schedule reconciliation failed:", error);
    }
    finally {
        if (!shuttingDown)
            reconciliationTimer = setTimeout(() => void reconcile(), 15000);
    }
}
void reconcile();
async function shutdown() {
    if (shuttingDown)
        return;
    shuttingDown = true;
    if (reconciliationTimer)
        clearTimeout(reconciliationTimer);
    try {
        await worker.close();
        await monitorQueue.close();
        await prisma.$disconnect();
        await redis.quit();
    }
    catch (error) {
        console.error("Worker shutdown failed:", error);
        process.exitCode = 1;
    }
}
process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());
