import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * LOCAL DEVELOPMENT SESSION ONLY. Lets a developer act as one of the synthetic
 * fixture users so tenant isolation can be seen in the browser. It is refused
 * unless APP_ENV=local and DEV_SESSION_SECRET is set. Production sign-in will be
 * Supabase Auth (see docs/adr/0001-stack-and-boundaries.md).
 */
export const SESSION_COOKIE = "grnded_dev_session";
const MAX_AGE_SECONDS = 8 * 60 * 60;

export type Session = { userId: string; issuedAt: number };

export function devSessionsEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.APP_ENV === "local" && typeof env.DEV_SESSION_SECRET === "string" && env.DEV_SESSION_SECRET.length >= 32;
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function encodeSession(userId: string, secret: string, now = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ userId, issuedAt: now })).toString("base64url");
  return `${payload}.${sign(payload, secret)}`;
}

export function decodeSession(token: string | undefined, secret: string, now = Date.now()): Session | null {
  if (!token) return null;
  const [payload, mac] = token.split(".");
  if (!payload || !mac) return null;
  const expected = Buffer.from(sign(payload, secret));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const s = JSON.parse(Buffer.from(payload, "base64url").toString()) as Session;
    if (typeof s.userId !== "string" || !/^[0-9a-f-]{36}$/.test(s.userId)) return null;
    if (now - s.issuedAt > MAX_AGE_SECONDS * 1000 || s.issuedAt > now + 60_000) return null;
    return s;
  } catch {
    return null;
  }
}

export function readCookie(cookieHeader: string | null, name: string): string | undefined {
  if (!cookieHeader) return undefined;
  for (const part of cookieHeader.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return undefined;
}

/** Resolve the signed-in user from a request. Never trusts a user id from the body or query. */
export function sessionFromCookieHeader(cookieHeader: string | null, env: NodeJS.ProcessEnv = process.env): Session | null {
  if (!devSessionsEnabled(env)) return null;
  return decodeSession(readCookie(cookieHeader, SESSION_COOKIE), env.DEV_SESSION_SECRET!);
}

export const SESSION_MAX_AGE_SECONDS = MAX_AGE_SECONDS;
