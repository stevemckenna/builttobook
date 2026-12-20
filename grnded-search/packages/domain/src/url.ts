import { DomainError } from "./errors";

/**
 * URL normalization and outbound-request safety (SPEC.md sections 8.2, 12, 14).
 * Pure functions: DNS resolution happens in the crawler, which must call
 * assertPublicAddress() for every resolved IP on every redirect hop.
 */

const TRACKING_PARAM_PREFIXES = ["utm_"];
const TRACKING_PARAMS = new Set(["gclid", "fbclid", "msclkid", "mc_cid", "mc_eid", "_ga", "_gl", "yclid"]);

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
  "metadata",
  "instance-data",
]);
const BLOCKED_SUFFIXES = [".localhost", ".local", ".internal", ".lan", ".home.arpa", ".corp"];

/** Lower-case host, strip leading www., trailing dot. Throws on garbage. */
export function normalizeDomain(input: string): string {
  const raw = input.trim().toLowerCase();
  if (!raw) throw new DomainError("BAD_INPUT", "domain is empty");
  let host: string;
  try {
    host = new URL(raw.includes("://") ? raw : `https://${raw}`).hostname;
  } catch {
    throw new DomainError("BAD_INPUT", `not a valid domain: ${input}`);
  }
  host = host.replace(/\.$/, "").replace(/^www\./, "");
  if (!host.includes(".") || host.startsWith(".") || host.length > 253) {
    throw new DomainError("BAD_INPUT", `not a valid public domain: ${input}`);
  }
  if (isIpLiteral(host)) throw new DomainError("BAD_INPUT", "IP addresses are not accepted as site domains");
  return host;
}

/**
 * Canonical form for de-duplicating pages: lower-case scheme and host, default
 * port removed, fragment removed, tracking parameters removed, remaining query
 * parameters sorted (meaningful parameters are kept), trailing slash removed
 * except on the root path. Path case is preserved because servers may treat it
 * as meaningful.
 */
export function normalizeUrl(input: string): string {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    throw new DomainError("BAD_INPUT", `not a valid URL: ${input}`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new DomainError("BAD_INPUT", `unsupported scheme: ${url.protocol}`);
  }
  url.hash = "";
  url.hostname = url.hostname.toLowerCase().replace(/\.$/, "");
  if ((url.protocol === "https:" && url.port === "443") || (url.protocol === "http:" && url.port === "80")) {
    url.port = "";
  }
  const kept = [...url.searchParams.entries()].filter(([k]) => {
    const key = k.toLowerCase();
    return !TRACKING_PARAMS.has(key) && !TRACKING_PARAM_PREFIXES.some((p) => key.startsWith(p));
  });
  kept.sort(([a, av], [b, bv]) => (a === b ? av.localeCompare(bv) : a.localeCompare(b)));
  url.search = "";
  for (const [k, v] of kept) url.searchParams.append(k, v);
  if (url.pathname.length > 1 && url.pathname.endsWith("/")) {
    url.pathname = url.pathname.replace(/\/+$/, "");
  }
  return url.toString();
}

export function isIpLiteral(host: string): boolean {
  const h = host.replace(/^\[|\]$/g, "");
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(h) || h.includes(":");
}

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let n = 0;
  for (const p of parts) {
    if (!/^\d{1,3}$/.test(p)) return null;
    const v = Number(p);
    if (v > 255) return null;
    n = n * 256 + v;
  }
  return n;
}

const IPV4_BLOCKED_CIDRS: Array<[string, number]> = [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16], // link-local, includes cloud metadata 169.254.169.254
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
];

function inCidr(ip: number, base: string, bits: number): boolean {
  const b = ipv4ToInt(base)!;
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return ((ip & mask) >>> 0) === ((b & mask) >>> 0);
}

/** True when an IP address must never be fetched (private, loopback, metadata, reserved). */
export function isBlockedAddress(address: string): boolean {
  const a = address.trim().toLowerCase().replace(/^\[|\]$/g, "");
  const v4 = ipv4ToInt(a);
  if (v4 !== null) return IPV4_BLOCKED_CIDRS.some(([base, bits]) => inCidr(v4, base, bits));
  if (!a.includes(":")) return true; // not an IP we understand: fail closed
  // IPv4-mapped / translated IPv6 (::ffff:a.b.c.d)
  const mapped = a.match(/^(?:::ffff:|::ffff:0:|64:ff9b::)(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (mapped) return isBlockedAddress(mapped[1]!);
  if (/^::ffff:[0-9a-f]{1,4}:[0-9a-f]{1,4}$/.test(a)) return true; // hex-mapped v4: fail closed
  if (a === "::" || a === "::1") return true;
  const first = parseInt(a.split(":")[0] || "0", 16);
  if ((first & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local
  if ((first & 0xffc0) === 0xfe80) return true; // fe80::/10 link local
  if ((first & 0xff00) === 0xff00) return true; // multicast
  if (a.startsWith("2001:db8")) return true; // documentation
  return false;
}

export function assertPublicAddress(address: string): void {
  if (isBlockedAddress(address)) {
    throw new DomainError("FORBIDDEN", "resolved address is private or reserved");
  }
}

export type OutboundUrlPolicy = {
  /** Registrable hosts the site owner authorized (normalized, no www.). */
  allowedHosts: string[];
};

/**
 * Validate a URL before any outbound request. Checks scheme, credentials,
 * port, hostname deny-lists, IP literals and the authorized-origin list.
 * Subdomains of an allowed host are permitted (www., blog.).
 */
export function assertFetchableUrl(input: string, policy: OutboundUrlPolicy): URL {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new DomainError("BAD_INPUT", "invalid URL");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new DomainError("FORBIDDEN", "only http and https are allowed");
  }
  if (url.username || url.password) throw new DomainError("FORBIDDEN", "credentials in URL are not allowed");
  if (url.port && url.port !== "80" && url.port !== "443") {
    throw new DomainError("FORBIDDEN", "non-standard ports are not allowed");
  }
  const host = url.hostname.toLowerCase().replace(/\.$/, "");
  if (isIpLiteral(host)) throw new DomainError("FORBIDDEN", "IP literal hosts are not allowed");
  if (BLOCKED_HOSTNAMES.has(host) || BLOCKED_SUFFIXES.some((s) => host.endsWith(s)) || !host.includes(".")) {
    throw new DomainError("FORBIDDEN", "internal hostnames are not allowed");
  }
  const bare = host.replace(/^www\./, "");
  const allowed = policy.allowedHosts.some((h) => bare === h || bare.endsWith(`.${h}`));
  if (!allowed) throw new DomainError("FORBIDDEN", "host is outside the authorized crawl scope");
  return url;
}
