import { describe, expect, it } from "vitest";
import { assertContentTransition, CONTENT_STATES, CONTENT_TRANSITIONS } from "./content-state";
import { assertJobTransition, isRetryable, retryDelayMs } from "./jobs";

describe("job state machine", () => {
  it("allows the happy path and retry scheduling", () => {
    expect(() => assertJobTransition("queued", "running")).not.toThrow();
    expect(() => assertJobTransition("running", "succeeded")).not.toThrow();
    expect(() => assertJobTransition("running", "queued")).not.toThrow();
    expect(() => assertJobTransition("queued", "blocked_budget")).not.toThrow();
  });
  it("rejects skips and leaving terminal states", () => {
    expect(() => assertJobTransition("queued", "succeeded")).toThrow(/not allowed/);
    expect(() => assertJobTransition("succeeded", "running")).toThrow();
    expect(() => assertJobTransition("cancelled", "queued")).toThrow();
  });
  it("never retries a write with unknown outcome", () => {
    expect(isRetryable({ status: 503, writeOutcomeUnknown: true })).toBe(false);
    expect(isRetryable({ status: 429 })).toBe(true);
    expect(isRetryable({ status: 400 })).toBe(false);
  });
  it("honors Retry-After and caps backoff", () => {
    expect(retryDelayMs(1, 7)).toBe(7000);
    expect(retryDelayMs(20, undefined, () => 0.999)).toBeLessThan(60_000);
  });
});

describe("content state machine", () => {
  it("rejects skipping review gates", () => {
    expect(() => assertContentTransition("Idea", "Drafting")).toThrow();
    expect(() => assertContentTransition("DraftReady", "EditorApproved")).toThrow();
    expect(() => assertContentTransition("QAReady", "Publishing")).toThrow();
    expect(() => assertContentTransition("CMSDraft", "Publishing")).toThrow();
  });
  it("every transition target is a known state", () => {
    for (const s of CONTENT_STATES) {
      for (const t of CONTENT_TRANSITIONS[s]) expect(CONTENT_STATES).toContain(t);
    }
  });
  it("publishing outcomes are published or reconcile", () => {
    expect(CONTENT_TRANSITIONS.Publishing).toEqual(["Published", "ReconcileRequired"]);
  });
});
