import { z } from "zod";
import { ProviderError } from "../errors";

/**
 * Minimal DataForSEO v3 transport: Basic auth, one task per Live call, the
 * shared response envelope, error-code mapping and a hard spend cap.
 * Field names come from docs.dataforseo.com/v3 (read 2026-12-20); see
 * docs/unverified-api-details.md for what a live response still has to confirm.
 */
export const DATAFORSEO_PROVIDER = "dataforseo";
export const DATAFORSEO_BASE_URL = "https://api.dataforseo.com";

export type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body: string; signal?: AbortSignal }) => Promise<{
  status: number;
  json(): Promise<unknown>;
}>;

const TaskSchema = z.object({
  id: z.string().optional(),
  status_code: z.number().int(),
  status_message: z.string().optional(),
  cost: z.number().nonnegative().nullable().optional(),
  result: z.array(z.unknown()).nullable().optional(),
});

const EnvelopeSchema = z.object({
  status_code: z.number().int(),
  status_message: z.string().optional(),
  cost: z.number().nonnegative().nullable().optional(),
  tasks: z.array(TaskSchema).nullable().optional(),
});

/**
 * Process-local spend guard in micro-dollars. It refuses a call whose estimate
 * would push spend past the cap, then records the vendor-reported cost. The DB
 * budget ledger stays the system of record; this guard is a second wall.
 */
export class SpendGuard {
  private spentMicros = 0;
  constructor(readonly capMicros: number) {
    if (!Number.isInteger(capMicros) || capMicros <= 0) throw new Error("spend cap must be a positive integer of micro-dollars");
  }
  get spent(): number {
    return this.spentMicros;
  }
  reserve(estimateMicros: number): void {
    if (this.spentMicros + estimateMicros > this.capMicros) {
      throw new ProviderError(
        "not_enabled",
        DATAFORSEO_PROVIDER,
        `spend cap reached: spent ${this.spentMicros} + estimate ${estimateMicros} > cap ${this.capMicros} micro-USD`,
      );
    }
  }
  record(actualMicros: number): void {
    this.spentMicros += actualMicros;
  }
}

export const usdToMicrosExact = (usd: number): number => Math.round(usd * 1_000_000);

export type DataForSeoClientOptions = {
  login: string;
  password: string;
  guard: SpendGuard;
  fetch?: FetchLike;
  baseUrl?: string;
  timeoutMs?: number;
};

export type LiveCallResult = { result: unknown[]; costUsd: number; taskId: string | null };

export class DataForSeoClient {
  private readonly authHeader: string;
  private readonly fetchImpl: FetchLike;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  constructor(private readonly opts: DataForSeoClientOptions) {
    if (!opts.login || !opts.password) throw new ProviderError("auth", DATAFORSEO_PROVIDER, "missing API login or password");
    // Built once; never logged or included in errors.
    this.authHeader = `Basic ${Buffer.from(`${opts.login}:${opts.password}`).toString("base64")}`;
    this.fetchImpl = opts.fetch ?? (globalThis.fetch as unknown as FetchLike);
    this.baseUrl = (opts.baseUrl ?? DATAFORSEO_BASE_URL).replace(/\/+$/, "");
    this.timeoutMs = opts.timeoutMs ?? 120_000; // resolve_goto_urls can add up to 40 s
  }

  get guard(): SpendGuard {
    return this.opts.guard;
  }

  /** POST one task to a Live endpoint. `path` starts with /v3/. */
  async live(path: string, task: Record<string, unknown>, estimateUsd: number, signal?: AbortSignal): Promise<LiveCallResult> {
    if (!path.startsWith("/v3/")) throw new Error("path must start with /v3/");
    this.opts.guard.reserve(usdToMicrosExact(estimateUsd));

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), this.timeoutMs);
    const onAbort = () => ctrl.abort();
    signal?.addEventListener("abort", onAbort, { once: true });
    let status: number;
    let body: unknown;
    try {
      if (signal?.aborted) throw new ProviderError("timeout", DATAFORSEO_PROVIDER, "request cancelled");
      const res = await this.fetchImpl(`${this.baseUrl}${path}`, {
        method: "POST",
        headers: { Authorization: this.authHeader, "Content-Type": "application/json" },
        body: JSON.stringify([task]),
        signal: ctrl.signal,
      });
      status = res.status;
      body = await res.json().catch(() => undefined);
    } catch (e) {
      if (e instanceof ProviderError) throw e;
      // A read call: no remote side effect beyond a possible charge, which we
      // cannot see here. Count the estimate as spent so the cap stays safe.
      this.opts.guard.record(usdToMicrosExact(estimateUsd));
      const aborted = ctrl.signal.aborted;
      throw new ProviderError(aborted ? "timeout" : "unavailable", DATAFORSEO_PROVIDER, aborted ? "request timed out" : "network error");
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    }

    if (status === 401) throw new ProviderError("auth", DATAFORSEO_PROVIDER, "HTTP 401 from DataForSEO");
    if (status === 402) throw new ProviderError("not_enabled", DATAFORSEO_PROVIDER, "HTTP 402: payment required");
    if (status === 429) throw new ProviderError("rate_limited", DATAFORSEO_PROVIDER, "HTTP 429", 60);
    if (status >= 500) throw new ProviderError("unavailable", DATAFORSEO_PROVIDER, `HTTP ${status}`);

    const env = EnvelopeSchema.safeParse(body);
    if (!env.success) throw new ProviderError("bad_response", DATAFORSEO_PROVIDER, "response envelope failed validation");
    const costUsd = env.data.cost ?? 0;
    this.opts.guard.record(usdToMicrosExact(costUsd));
    throwForCode(env.data.status_code, env.data.status_message);
    const t = env.data.tasks?.[0];
    if (!t) throw new ProviderError("bad_response", DATAFORSEO_PROVIDER, "response had no task");
    throwForCode(t.status_code, t.status_message);
    return { result: t.result ?? [], costUsd, taskId: t.id ?? null };
  }
}

/** Map DataForSEO status codes (docs /v3/appendix/errors) to normalized kinds. */
export function throwForCode(code: number, message?: string): void {
  if (code >= 20000 && code < 30000) return;
  const msg = `DataForSEO ${code}${message ? `: ${message}` : ""}`;
  if (code === 40202) throw new ProviderError("rate_limited", DATAFORSEO_PROVIDER, msg, 60);
  if (code >= 40100 && code < 40200) throw new ProviderError("auth", DATAFORSEO_PROVIDER, msg);
  if (code >= 40200 && code < 40300) throw new ProviderError("not_enabled", DATAFORSEO_PROVIDER, msg);
  if (code >= 50000) throw new ProviderError("unavailable", DATAFORSEO_PROVIDER, msg);
  throw new ProviderError("bad_response", DATAFORSEO_PROVIDER, msg);
}
