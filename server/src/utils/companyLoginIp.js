import { isIP } from "node:net";

export const normalizeLoginIp = (value) => {
  let ip = String(value || "").trim().toLowerCase();
  if (ip.startsWith("::ffff:") && isIP(ip.slice(7)) === 4) {
    ip = ip.slice(7);
  }
  if (!isIP(ip)) return null;
  return isIP(ip) === 6 ? new URL(`http://[${ip}]`).hostname.slice(1, -1) : ip;
};

