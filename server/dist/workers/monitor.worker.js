import { Worker } from "bullmq";
import { z } from "zod";
import { redis } from "../lib/redis.js";
import { prisma } from "../lib/prisma.js";
import { runMonitorCheck } from "../modules/monitor/monitor.service.js";
import { monitorQueue } from "../queues/monitor.queue.js";
import { reconcileMonitorSchedules } from "../queues/monitor.scheduler.js";
const concurrency = z.coerce.number().int().min(1).max(50).default(3)
    .parse(process.env.MONITOR_WORKER_CONCURRENCY);
const jobDataSchema = z.object({ monitorId: z.string().min(1) });
const worker = new Worker("monitor-checks", async (job) => {
    const { monitorId } = jobDataSchema.parse(job.data);
    const monitor = await prisma.monitor.findUnique({ where: { id: monitorId } });
    if (!monitor) {
        console.log(`Monitor ${monitorId} no longer exists; skipping job ${job.id}`);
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
async function reconcile() {
    try {
        await reconcileMonitorSchedules();
    }
    catch (error) {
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
