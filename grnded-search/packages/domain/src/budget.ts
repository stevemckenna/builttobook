import type { UsdMicros } from "./money";

/**
 * Budget policy (SPEC.md section 11.3 pilot budgets). The database performs
 * the atomic reservation; this module holds the shared decision rules so the
 * UI, API and worker agree on thresholds.
 */
export const BUDGET_WARN_RATIO = 0.7;
export const BUDGET_BLOCK_OPTIONAL_RATIO = 0.9;

export type BudgetStatus = "ok" | "warn" | "block_optional" | "exhausted";

export type BudgetSnapshot = { maxMicros: UsdMicros; reservedMicros: UsdMicros; spentMicros: UsdMicros };

export function committedMicros(b: BudgetSnapshot): UsdMicros {
  return b.reservedMicros + b.spentMicros;
}

export function budgetStatus(b: BudgetSnapshot): BudgetStatus {
  if (b.maxMicros <= 0) return "exhausted";
  const ratio = committedMicros(b) / b.maxMicros;
  if (ratio >= 1) return "exhausted";
  if (ratio >= BUDGET_BLOCK_OPTIONAL_RATIO) return "block_optional";
  if (ratio >= BUDGET_WARN_RATIO) return "warn";
  return "ok";
}

/** Whether a new reservation may proceed. Optional work stops at 90%, all work at 100%. */
export function canReserve(b: BudgetSnapshot, amount: UsdMicros, optional: boolean): boolean {
  if (amount < 0) return false;
  const after = committedMicros(b) + amount;
  if (after > b.maxMicros) return false;
  if (optional && after / b.maxMicros >= BUDGET_BLOCK_OPTIONAL_RATIO) return false;
  return true;
}
