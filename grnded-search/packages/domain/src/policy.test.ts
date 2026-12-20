import { describe, expect, it } from "vitest";
import { budgetStatus, canReserve } from "./budget";
import { usdToMicros } from "./money";
import { can } from "./permissions";
import { CreateSiteInputSchema } from "./schemas";

describe("budget policy", () => {
  const b = { maxMicros: usdToMicros(50), reservedMicros: 0, spentMicros: usdToMicros(30) };
  it("reports warn / block thresholds", () => {
    expect(budgetStatus(b)).toBe("ok");
    expect(budgetStatus({ ...b, spentMicros: usdToMicros(36) })).toBe("warn");
    expect(budgetStatus({ ...b, spentMicros: usdToMicros(46) })).toBe("block_optional");
    expect(budgetStatus({ ...b, spentMicros: usdToMicros(50) })).toBe("exhausted");
  });
  it("blocks optional work at 90% and all work at 100%", () => {
    expect(canReserve(b, usdToMicros(15), true)).toBe(false); // 45/50 = 90%
    expect(canReserve(b, usdToMicros(15), false)).toBe(true);
    expect(canReserve(b, usdToMicros(21), false)).toBe(false);
    expect(canReserve(b, -1, false)).toBe(false);
  });
});

describe("authorization matrix", () => {
  it("only owners publish live, and never automated jobs", () => {
    expect(can({ role: "owner", assignedToSite: true }, "cms.publish_live")).toBe(true);
    expect(can({ role: "owner", assignedToSite: true, isAutomated: true }, "cms.publish_live")).toBe(false);
    expect(can({ role: "strategist", assignedToSite: true }, "cms.publish_live")).toBe(false);
  });
  it("editors need explicit site grants", () => {
    expect(can({ role: "editor", assignedToSite: true }, "cms.create_draft")).toBe(false);
    expect(can({ role: "editor", assignedToSite: true, siteGrants: ["cms.create_draft"] }, "cms.create_draft")).toBe(
      true,
    );
  });
  it("denies site actions without an assignment", () => {
    expect(can({ role: "owner", assignedToSite: false }, "site.read_metrics")).toBe(false);
    expect(can({ role: "client_reviewer", assignedToSite: true }, "content.create")).toBe(false);
  });
  it("viewers cannot send outbound", () => {
    expect(can({ role: "viewer", assignedToSite: true }, "outbound.send")).toBe(false);
  });
});

describe("CreateSiteInputSchema", () => {
  it("normalizes the domain", () => {
    const r = CreateSiteInputSchema.parse({
      clientId: "6f1f7f0e-3a1b-4c55-9a39-1f2b0c1d2e3f",
      domain: "https://WWW.Prairie-Survey.example/",
      country: "CA",
      locale: "en-CA",
      timezone: "America/Edmonton",
    });
    expect(r.domain).toBe("prairie-survey.example");
  });
  it("rejects IP domains", () => {
    expect(
      CreateSiteInputSchema.safeParse({
        clientId: "6f1f7f0e-3a1b-4c55-9a39-1f2b0c1d2e3f",
        domain: "192.168.0.10",
        country: "CA",
        locale: "en-CA",
        timezone: "America/Edmonton",
      }).success,
    ).toBe(false);
  });
});
