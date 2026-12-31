import { type FocusTarget } from "../types";

/** Whether two targets name the same part of the table. */
export default function isSameTarget(
  a: FocusTarget | null,
  b: FocusTarget | null,
): boolean {
  if (a == null || b == null) return a === b;
  if (a.field !== b.field || a.kind !== b.kind) return false;
  if (a.kind === "cell" && b.kind === "cell") return a.id === b.id;
  if (a.kind === "columnGroup" && b.kind === "columnGroup") {
    return a.level === b.level;
  }
  return true;
}
