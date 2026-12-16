import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { isPublicIp } from "./is-public-ip.js";
export async function resolvePublicAddresses(hostname) {
    // URL.hostname retains brackets around IPv6 literals.
    const host = hostname.startsWith("[") && hostname.endsWith("]")
        ? hostname.slice(1, -1)
        : hostname;
    const family = isIP(host);
    const addresses = family
        ? [{ address: host, family }]
        : await lookup(host, { all: true });
    if (addresses.length === 0 || addresses.some(({ address }) => !isPublicIp(address))) {
        throw new Error("Hostname does not resolve exclusively to public addresses");
    }
    return addresses;
}
