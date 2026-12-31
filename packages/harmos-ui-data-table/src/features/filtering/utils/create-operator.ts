import { type BuiltInFilterOperator } from "../types";

/**
 * What an operator compares. `readValue` returns null for a value that is empty or not valid. The
 * text of the operator stands in `labels.operators`, so that an app can translate it.
 */
interface OperatorOptions<Expected> {
  value: string;
  headerLabel?: string;
  readValue: (value: unknown) => Expected | null;
  passes: (cell: unknown, expected: Expected) => boolean;
  getValueAsString?: (value: unknown) => string;
}

/** Creates an operator that filters nothing until the rule has a value. */
export default function createOperator<Expected>({
  readValue,
  passes,
  ...operator
}: OperatorOptions<Expected>): BuiltInFilterOperator {
  return {
    ...operator,
    getApplyFilterFn(item) {
      const expected = readValue(item.value);
      if (expected == null) return null;
      return (cell) => passes(cell, expected);
    },
  };
}

/** Creates `isAnyOf`, whose value is a list. A single value counts as a list of one. */
export function createAnyOfOperator<Key extends string | number>(
  readKey: (value: unknown) => Key | null,
): BuiltInFilterOperator {
  return createOperator({
    value: "isAnyOf",
    readValue(value) {
      const keys = new Set<Key>();
      for (const item of Array.isArray(value) ? value : [value]) {
        const key = readKey(item);
        if (key != null) keys.add(key);
      }
      return keys.size === 0 ? null : keys;
    },
    passes(cell, keys) {
      // A multi-select cell holds a list, and one common value is enough.
      for (const item of Array.isArray(cell) ? cell : [cell]) {
        const key = readKey(item);
        if (key != null && keys.has(key)) return true;
      }
      return false;
    },
    getValueAsString: (value) =>
      Array.isArray(value) ? value.join(", ") : String(value ?? ""),
  });
}

/** Whether a cell shows no value. A failed calculation or date (`NaN`) counts as empty too. */
function isEmptyCell(cell: unknown) {
  if (cell == null || cell === "" || Number.isNaN(cell)) return true;
  if (cell instanceof Date) return Number.isNaN(cell.getTime());
  return Array.isArray(cell) && cell.length === 0;
}

/** The operators that need no value. */
export const EMPTY_OPERATORS: ReadonlyArray<BuiltInFilterOperator> = [
  {
    value: "isEmpty",
    requiresFilterValue: false,
    getApplyFilterFn: () => isEmptyCell,
  },
  {
    value: "isNotEmpty",
    requiresFilterValue: false,
    getApplyFilterFn: () => (cell) => !isEmptyCell(cell),
  },
];
