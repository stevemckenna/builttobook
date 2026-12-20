import { DomainError } from "./errors";

export type TransitionTable<S extends string> = Readonly<Record<S, readonly S[]>>;

export function canTransition<S extends string>(table: TransitionTable<S>, from: S, to: S): boolean {
  return table[from]?.includes(to) ?? false;
}

/** Fail closed: unknown or skipped transitions throw INVALID_TRANSITION (HTTP 409). */
export function assertTransition<S extends string>(table: TransitionTable<S>, from: S, to: S, what: string): void {
  if (!canTransition(table, from, to)) {
    throw new DomainError("INVALID_TRANSITION", `${what}: ${from} -> ${to} is not allowed`);
  }
}
