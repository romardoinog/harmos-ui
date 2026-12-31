import { type ColumnType } from "../../../types/column";
import { type SortComparator } from "../types";

// `base` ignores the letter case, and `numeric` puts "Room 2" before "Room 10".
const COLLATOR = new Intl.Collator(undefined, {
  sensitivity: "base",
  numeric: true,
});

function toNumberKey(value: unknown): number | null {
  if (value == null || value === "") return null;
  const key = Number(value);
  return Number.isNaN(key) ? null : key;
}

function toDateKey(value: unknown): number | null {
  if (value == null || value === "") return null;
  const date = value instanceof Date ? value : new Date(String(value));
  const key = date.getTime();
  return Number.isNaN(key) ? null : key;
}

/** Puts an empty cell before every other one. Returns null if both cells have a value. */
function compareEmpty(a: unknown, b: unknown): number | null {
  if (a == null) return b == null ? 0 : -1;
  return b == null ? 1 : null;
}

function compareKeys(a: number | null, b: number | null): number {
  if (a == null || b == null) return compareEmpty(a, b) ?? 0;
  return a - b;
}

const compareNumbers: SortComparator = (a, b) =>
  compareKeys(toNumberKey(a), toNumberKey(b));

const compareDates: SortComparator = (a, b) =>
  compareKeys(toDateKey(a), toDateKey(b));

const compareTexts: SortComparator = (a, b) => {
  const empty = compareEmpty(a, b);
  if (empty != null) return empty;
  if (typeof a === "number" && typeof b === "number") return a - b;
  return COLLATOR.compare(String(a), String(b));
};

/** Returns how the cells of a column type sort upwards. An empty cell comes first. */
export default function getDefaultComparator(type: ColumnType): SortComparator {
  if (type === "number" || type === "boolean") return compareNumbers;
  if (type === "date" || type === "dateTime") return compareDates;
  return compareTexts;
}
