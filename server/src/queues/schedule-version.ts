import { Redis } from "ioredis";

export const scheduleVersionKey = "monitor-checks:schedule-version";
let publisher: Redis | undefined;

// A missed notification is recovered by the worker's periodic full sync.
export async function notifyScheduleChange() {
  if (!process.env.REDIS_URL) return;
  try {
    if (!publisher) {
      publisher = new Redis(process.env.REDIS_URL, {
        connectTimeout: 1500,
        commandTimeout: 2000,
        maxRetriesPerRequest: 1,
        retryStrategy: () => null,
      });
      publisher.on("error", (error) => console.error("Schedule notification:", error.message));
      publisher.on("end", () => { publisher = undefined; });
    }
    await publisher.incr(scheduleVersionKey);
  } catch (error) {
    console.error("Schedule notification failed:", error);
  }
}
