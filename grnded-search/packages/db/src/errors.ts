import { DomainError, type ErrorCode } from "@grnded/domain";

const PREFIXES: ErrorCode[] = [
  "BUDGET_EXCEEDED",
  "INVALID_TRANSITION",
  "NOT_FOUND",
  "UNAUTHENTICATED",
  "BAD_INPUT",
  "FORBIDDEN",
];

/**
 * Map database errors to domain errors without leaking SQL detail.
 * RLS WITH CHECK failures and permission errors become NOT_FOUND so callers
 * cannot probe other tenants.
 */
export function mapDbError(e: unknown): never {
  const err = e as { code?: string; message?: string };
  const msg = err.message ?? "";
  const prefix = PREFIXES.find((p) => msg.startsWith(`${p}`));
  if (prefix) throw new DomainError(prefix, msg.split(":").slice(1).join(":").trim() || prefix.toLowerCase());
  if (msg.startsWith("APPEND_ONLY") || msg.startsWith("IMMUTABLE_FIELD") || msg.startsWith("ATTEMPTS_EXHAUSTED")) {
    throw new DomainError("INVALID_TRANSITION", msg);
  }
  if (err.code === "42501") throw new DomainError("NOT_FOUND", "not found"); // insufficient privilege / RLS
  if (err.code === "23505") throw new DomainError("INVALID_TRANSITION", "already exists");
  if (err.code === "23503") throw new DomainError("NOT_FOUND", "referenced record not found");
  if (err.code === "23514" || err.code === "22P02") throw new DomainError("BAD_INPUT", "invalid value");
  throw e;
}
