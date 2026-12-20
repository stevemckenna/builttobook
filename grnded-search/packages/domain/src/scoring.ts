/**
 * B2B opportunity score (SPEC.md section 8.4). Original Grnded design.
 * Each factor is 0..1 or null (unknown). Weights are configurable and versioned.
 */
export const SCORE_VERSION = "opp-score-1.0";

export type ScoreFactors = {
  serviceFit: number | null;
  buyerIntent: number | null;
  contentGap: number | null;
  feasibility: number | null;
  demand: number | null;
  effortInverse: number | null;
};

export type ScoreWeights = Record<keyof ScoreFactors, number>;

export const DEFAULT_WEIGHTS: ScoreWeights = {
  serviceFit: 0.3,
  buyerIntent: 0.25,
  contentGap: 0.15,
  feasibility: 0.15,
  demand: 0.1,
  effortInverse: 0.05,
};

export type OpportunityScore = {
  version: string;
  /** 0..100, or null when the score cannot be computed honestly. */
  score: number | null;
  provisional: boolean;
  /** Share of total weight backed by known factors, 0..1. */
  confidence: number;
  unknownFactors: (keyof ScoreFactors)[];
  components: Partial<Record<keyof ScoreFactors, number>>;
  override?: { score: number; reason: string; by: string };
};

function checkFactor(name: string, v: number | null): void {
  if (v !== null && (!Number.isFinite(v) || v < 0 || v > 1)) {
    throw new RangeError(`factor ${name} must be within 0..1 or null, got ${v}`);
  }
}

export function scoreOpportunity(factors: ScoreFactors, weights: ScoreWeights = DEFAULT_WEIGHTS): OpportunityScore {
  const keys = Object.keys(weights) as (keyof ScoreFactors)[];
  const totalWeight = keys.reduce((s, k) => s + weights[k], 0);
  if (Math.abs(totalWeight - 1) > 1e-9) throw new RangeError("weights must sum to 1");

  const unknownFactors: (keyof ScoreFactors)[] = [];
  const components: Partial<Record<keyof ScoreFactors, number>> = {};
  let knownWeight = 0;
  let weighted = 0;
  for (const k of keys) {
    const v = factors[k];
    checkFactor(k, v);
    if (v === null) {
      unknownFactors.push(k);
      continue;
    }
    knownWeight += weights[k];
    weighted += v * weights[k];
    components[k] = round2(v * weights[k] * 100);
  }

  const confidence = round2(knownWeight);
  // Renormalize only when fit and intent are known; otherwise refuse to score.
  if (factors.serviceFit === null || factors.buyerIntent === null) {
    return { version: SCORE_VERSION, score: null, provisional: true, confidence, unknownFactors, components };
  }
  const score = round2((weighted / knownWeight) * 100);
  return {
    version: SCORE_VERSION,
    score,
    provisional: unknownFactors.length > 0,
    confidence,
    unknownFactors,
    components,
  };
}

export function overrideScore(s: OpportunityScore, score: number, reason: string, by: string): OpportunityScore {
  if (!reason.trim()) throw new RangeError("an override needs a reason");
  if (score < 0 || score > 100) throw new RangeError("override score must be 0..100");
  return { ...s, override: { score, reason: reason.trim(), by } };
}

export function effectiveScore(s: OpportunityScore): number | null {
  return s.override ? s.override.score : s.score;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
