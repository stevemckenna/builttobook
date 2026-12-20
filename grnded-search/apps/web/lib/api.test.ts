import { FX } from "@grnded/db";
const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://postgres@localhost:54329/grnded_test";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { encodeSession, SESSION_COOKIE, decodeSession } from "./session";

const SECRET = "x".repeat(40);

beforeAll(() => {
  process.env.APP_ENV = "local";
  process.env.DEV_SESSION_SECRET = SECRET;
  process.env.DATABASE_URL = TEST_DATABASE_URL;
});
afterAll(async () => {
  const { getPool } = await import("./db");
  await getPool().end();
});

const req = (url: string, user?: string) =>
  new Request(`http://localhost${url}`, {
    headers: user ? { cookie: `${SESSION_COOKIE}=${encodeSession(user, SECRET)}` } : {},
  });

describe("session tokens", () => {
  it("reject tampering, wrong secret and expiry", () => {
    const t = encodeSession(FX.users.ownerA, SECRET);
    expect(decodeSession(t, SECRET)?.userId).toBe(FX.users.ownerA);
    expect(decodeSession(t, "y".repeat(40))).toBeNull();
    const [p, m] = t.split(".");
    const forged = Buffer.from(JSON.stringify({ userId: FX.users.ownerB, issuedAt: Date.now() })).toString("base64url");
    expect(decodeSession(`${forged}.${m}`, SECRET)).toBeNull();
    expect(decodeSession(`${p}.${m}`, SECRET, Date.now() + 9 * 3600 * 1000)).toBeNull();
  });
});

describe("GET /api/v1/sites", () => {
  it("requires a session", async () => {
    const { GET } = await import("../app/api/v1/sites/route");
    const res = await GET(req("/api/v1/sites"));
    expect(res.status).toBe(401);
    expect(res.headers.get("x-correlation-id")).toBeTruthy();
  });

  it("returns only the caller's tenant", async () => {
    const { GET } = await import("../app/api/v1/sites/route");
    const a = await (await GET(req("/api/v1/sites", FX.users.ownerA))).json();
    const b = await (await GET(req("/api/v1/sites", FX.users.ownerB))).json();
    const aIds = a.data.map((s: { id: string }) => s.id);
    const bIds = b.data.map((s: { id: string }) => s.id);
    expect(aIds).toContain(FX.siteA1);
    expect(aIds).not.toContain(FX.siteB1);
    expect(bIds).toEqual([FX.siteB1]);
  });
});

describe("GET /api/v1/sites/:id", () => {
  it("denies another tenant's site with a non-leaking 404", async () => {
    const { GET } = await import("../app/api/v1/sites/[siteId]/route");
    const call = (site: string, user: string) =>
      GET(req(`/api/v1/sites/${site}`, user), { params: Promise.resolve({ siteId: site }) });
    expect((await call(FX.siteA1, FX.users.ownerA)).status).toBe(200);
    const cross = await call(FX.siteA1, FX.users.ownerB);
    const missing = await call("c0000000-0000-4000-8000-000000000000", FX.users.ownerB);
    expect(cross.status).toBe(404);
    expect(missing.status).toBe(404);
    const [cb, mb] = [await cross.json(), await missing.json()];
    expect(cb.message).toBe(mb.message);
  });

  it("an editor cannot reach a site they are not assigned to", async () => {
    const { GET } = await import("../app/api/v1/sites/[siteId]/route");
    const res = await GET(req(`/api/v1/sites/${FX.siteA2}`, FX.users.editorA), {
      params: Promise.resolve({ siteId: FX.siteA2 }),
    });
    expect(res.status).toBe(404);
  });

  it("garbage ids are 404, not 500", async () => {
    const { GET } = await import("../app/api/v1/sites/[siteId]/route");
    const res = await GET(req("/api/v1/sites/'; drop table sites;--", FX.users.ownerA), {
      params: Promise.resolve({ siteId: "'; drop table sites;--" }),
    });
    expect(res.status).toBe(404);
  });
});
