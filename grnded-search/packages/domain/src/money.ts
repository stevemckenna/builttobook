/**
 * Money is stored as integer micro-dollars (1 USD = 1_000_000) so budget
 * arithmetic never drifts through floating point.
 */
export type UsdMicros = number;

export const MICROS_PER_USD = 1_000_000;

export function usdToMicros(usd: number): UsdMicros {
  if (!Number.isFinite(usd) || usd < 0) throw new RangeError(`invalid USD amount: ${usd}`);
  return Math.round(usd * MICROS_PER_USD);
}

export function microsToUsd(micros: UsdMicros): number {
  return micros / MICROS_PER_USD;
}

export function formatUsd(micros: UsdMicros): string {
  return `$${microsToUsd(micros).toFixed(2)}`;
}
