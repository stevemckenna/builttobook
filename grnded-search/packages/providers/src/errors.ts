/** Normalized provider failures. Adapters map vendor errors into these. */
export type ProviderErrorKind =
  | "rate_limited"
  | "timeout"
  | "unavailable"
  | "bad_response"
  | "auth"
  | "not_enabled"
  | "write_outcome_unknown";

export class ProviderError extends Error {
  readonly kind: ProviderErrorKind;
  readonly provider: string;
  readonly retryAfterSeconds?: number;
  constructor(kind: ProviderErrorKind, provider: string, message: string, retryAfterSeconds?: number) {
    super(message);
    this.name = "ProviderError";
    this.kind = kind;
    this.provider = provider;
    this.retryAfterSeconds = retryAfterSeconds;
  }
  get transient(): boolean {
    return this.kind === "rate_limited" || this.kind === "timeout" || this.kind === "unavailable";
  }
  get writeOutcomeUnknown(): boolean {
    return this.kind === "write_outcome_unknown";
  }
}
