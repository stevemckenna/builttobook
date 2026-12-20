import { describe, expect, it } from "vitest";
import { effectiveScore, overrideScore, scoreOpportunity, type ScoreFactors } from "./scoring";

const full: ScoreFactors = {
  serviceFit: 0.9,
  buyerIntent: 0.8,
  contentGap: 0.5,
  feasibility: 0.4,
  demand: 0.3,
  effortInverse: 0.6,
};

describe("scoreOpportunity", () => {
  it("computes a weighted 0..100 score with full confidence", () => {
    const s = scoreOpportunity(full);
    // 0.27 + 0.2 + 0.075 + 0.06 + 0.03 + 0.03 = 0.665
    expect(s.score).toBe(66.5);
    expect(s.confidence).toBe(1);
    expect(s.provisional).toBe(false);
  });
  it("is monotonic in every factor", () => {
    const base = scoreOpportunity(full).score!;
    for (const k of Object.keys(full) as (keyof ScoreFactors)[]) {
      const bumped = scoreOpportunity({ ...full, [k]: Math.min(1, (full[k] ?? 0) + 0.1) }).score!;
      expect(bumped).toBeGreaterThanOrEqual(base);
    }
  });
  it("renormalizes and flags provisional when optional factors are unknown", () => {
    const s = scoreOpportunity({ ...full, demand: null, feasibility: null });
    expect(s.provisional).toBe(true);
    expect(s.confidence).toBe(0.75);
    expect(s.unknownFactors).toEqual(["feasibility", "demand"]);
    expect(s.score).not.toBeNull();
  });
  it("refuses to score when fit or intent is unknown", () => {
    expect(scoreOpportunity({ ...full, serviceFit: null }).score).toBeNull();
    expect(scoreOpportunity({ ...full, buyerIntent: null }).score).toBeNull();
  });
  it("rejects out-of-range factors", () => {
    expect(() => scoreOpportunity({ ...full, demand: 1.2 })).toThrow();
  });
  it("records overrides with a reason", () => {
    const s = overrideScore(scoreOpportunity(full), 90, "Client named this their top service", "steve");
    expect(effectiveScore(s)).toBe(90);
    expect(s.score).toBe(66.5);
    expect(() => overrideScore(s, 90, "  ", "steve")).toThrow();
  });
});
