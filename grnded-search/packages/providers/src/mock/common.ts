import type { Provenance } from "@grnded/domain";
import { ProviderError } from "../errors";
import { requestHash, sha256 } from "../hash";
import type { CallOptions, Result } from "../types";

export type MockScenario = "success" | "empty" | "rate_limited" | "timeout" | "malformed";

export type MockOptions = {
  scenario?: MockScenario;
  /** Fixed clock for reproducible provenance. */
  now?: () => Date;
};

export const FIXED_EPOCH = new Date("2026-12-01T12:00:00.000Z");

/** Deterministic 0..1 generator seeded from a string. */
export function seededRandom(seed: string): () => number {
  let h = parseInt(sha256(seed).slice(7, 15), 16) >>> 0;
  return () => {
    h = (h + 0x6d2b79f5) >>> 0;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class MockBase {
  protected readonly scenario: MockScenario;
  protected readonly now: () => Date;
  constructor(readonly name: string, opts: MockOptions = {}) {
    this.scenario = opts.scenario ?? "success";
    this.now = opts.now ?? (() => FIXED_EPOCH);
  }

  /** Applies abort, scenario failures and wraps the result with provenance marked mock. */
  protected async run<T>(
    endpoint: string,
    payload: unknown,
    opts: CallOptions | undefined,
    produce: () => T,
    empty: T,
  ): Promise<Result<T>> {
    if (opts?.signal?.aborted) throw new ProviderError("timeout", this.name, "request cancelled");
    switch (this.scenario) {
      case "rate_limited":
        throw new ProviderError("rate_limited", this.name, "mock 429", 30);
      case "timeout":
        throw new ProviderError("timeout", this.name, "mock timeout");
      case "malformed":
        throw new ProviderError("bad_response", this.name, "mock response failed normalization");
      default:
        break;
    }
    const provenance: Provenance = {
      provider: this.name,
      endpoint,
      fetchedAt: this.now().toISOString(),
      requestHash: requestHash(this.name, endpoint, payload),
      estimatedUsd: 0,
      actualUsd: 0,
      mock: true,
    };
    const data = this.scenario === "empty" ? empty : produce();
    const warnings = ["mock data: not an observation of any real search engine or site"];
    if (this.scenario === "empty") warnings.push("provider returned no rows");
    return { data, provenance, warnings };
  }
}
