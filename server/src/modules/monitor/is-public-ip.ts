import ipaddr from "ipaddr.js";

export function isPublicIp(address: string): boolean {
  if (!ipaddr.isValid(address)) {
    return false;
  }

  const ip = ipaddr.process(address);
  return ip.range() === "unicast";
}
