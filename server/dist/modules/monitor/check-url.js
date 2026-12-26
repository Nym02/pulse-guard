import { resolvePublicAddresses } from "./resolve-public-addresses.js";
import { requestPinned } from "./request-pinned.js";
export async function checkUrl(url) {
    const startedAt = performance.now();
    try {
        const target = new URL(url);
        const addresses = await resolvePublicAddresses(target.hostname);
        const pinned = addresses[0];
        if (!pinned)
            throw new Error("No address available");
        const statusCode = await requestPinned(target, pinned);
        return {
            success: statusCode >= 200 && statusCode < 300,
            statusCode,
            latencyMs: Math.round(performance.now() - startedAt),
        };
    }
    catch {
        return {
            success: false,
            statusCode: null,
            latencyMs: Math.round(performance.now() - startedAt),
        };
    }
}
