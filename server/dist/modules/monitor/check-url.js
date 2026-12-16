import { resolvePublicAddresses } from "./resolve-public-addresses.js";
import { requestPinned } from "./request-pinned.js";
const allowedUrls = new Set([
    "https://example.com",
    "https://www.google.com",
    "https://nayeem.vercel.app"
]);
export function isAllowedUrl(url) {
    return allowedUrls.has(url);
}
export async function checkUrl(url) {
    if (!isAllowedUrl(url)) {
        throw new Error("URL is not allowed for the demo");
    }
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
