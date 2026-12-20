import { type TransitionTable, assertTransition } from "./state-machine";

/** Job lifecycle from SPEC.md section 8.1. */
export const JOB_STATES = [
  "queued",
  "running",
  "succeeded",
  "failed",
  "awaiting_input",
  "cancelled",
  "blocked_budget",
] as const;
export type JobState = (typeof JOB_STATES)[number];

export const JOB_TRANSITIONS: TransitionTable<JobState> = {
  queued: ["running", "cancelled", "blocked_budget"],
  running: ["succeeded", "failed", "awaiting_input", "cancelled", "queued"], // queued = scheduled retry
  awaiting_input: ["queued", "cancelled"],
  blocked_budget: ["queued", "cancelled"],
  failed: ["queued"], // operator replay only; attempt cap enforced separately
  succeeded: [],
  cancelled: [],
};

export const TERMINAL_JOB_STATES: readonly JobState[] = ["succeeded", "cancelled"];
export const MAX_AUTOMATED_ATTEMPTS = 3;

export function assertJobTransition(from: JobState, to: JobState): void {
  assertTransition(JOB_TRANSITIONS, from, to, "job");
}

/** Errors worth an automatic retry. Quality failures are business states, not retries. */
export function isRetryable(err: { status?: number; transient?: boolean; writeOutcomeUnknown?: boolean }): boolean {
  if (err.writeOutcomeUnknown) return false; // reconcile first, never blind-retry a write
  if (err.transient) return true;
  return err.status === 429 || (err.status !== undefined && err.status >= 500 && err.status <= 599);
}

/** Exponential backoff with full jitter; honors Retry-After when given (seconds). */
export function retryDelayMs(attempt: number, retryAfterSeconds?: number, rand: () => number = Math.random): number {
  if (retryAfterSeconds !== undefined && retryAfterSeconds >= 0) return Math.ceil(retryAfterSeconds * 1000);
  const base = 1000 * 2 ** Math.max(0, attempt - 1);
  const capped = Math.min(base, 60_000);
  return Math.floor(rand() * capped);
}
