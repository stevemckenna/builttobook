import type { SiteSummary } from "@grnded/db";

export type NextAction = { tone: "ok" | "warn" | "stop"; label: string; detail: string };

/** Portfolio shows exceptions and next actions, not decorative metrics (SPEC.md 4.4). */
export function nextAction(s: SiteSummary): NextAction {
  if (s.status !== "active") return { tone: "stop", label: "Paused", detail: "No jobs or external actions run while paused." };
  if (!s.crawlConsent) {
    return {
      tone: "warn",
      label: "Needs crawl consent",
      detail: "Record written consent and allowed origins before any audit.",
    };
  }
  return { tone: "ok", label: "Ready for audit", detail: "Prospect audit arrives in Phase 1 (mock data only)." };
}
