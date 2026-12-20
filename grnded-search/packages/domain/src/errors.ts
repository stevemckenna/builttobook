/**
 * Application error codes and their HTTP mapping (SPEC.md section 7).
 * Permission failures use NOT_FOUND where revealing existence would leak tenancy.
 */
export const ERROR_HTTP_STATUS = {
  BAD_INPUT: 400,
  UNAUTHENTICATED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  INVALID_TRANSITION: 409,
  STALE_REVISION: 409,
  GATE_FAILED: 422,
  BUDGET_EXCEEDED: 429,
  RATE_LIMITED: 429,
  PROVIDER_UNAVAILABLE: 503,
  NOT_ENABLED: 503,
} as const;

export type ErrorCode = keyof typeof ERROR_HTTP_STATUS;

export class DomainError extends Error {
  readonly code: ErrorCode;
  readonly httpStatus: number;
  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = "DomainError";
    this.code = code;
    this.httpStatus = ERROR_HTTP_STATUS[code];
  }
}
