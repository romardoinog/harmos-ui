import { type AggregationFunction } from "./types";

const COUNT_FORMAT = new Intl.NumberFormat();

function formatCount(value: unknown): string {
  return typeof value === "number" ? COUNT_FORMAT.format(value) : "";
}

function addNumbers(values: ReadonlyArray<unknown>) {
  let total = 0;
  let count = 0;
  for (let i = 0, len = values.length; i < len; i++) {
    const value = values[i];
    if (typeof value !== "number" || Number.isNaN(value)) continue;
    total += value;
    count++;
  }
  return { total, count };
}

/** Finds the number or the date that lies furthest in one direction: 1 is the largest one. */
function findExtreme(values: ReadonlyArray<unknown>, direction: 1 | -1) {
  let extreme: number | Date | null = null;
  for (let i = 0, len = values.length; i < len; i++) {
    const value = values[i];
    if (typeof value !== "number" && !(value instanceof Date)) continue;
    if (Number.isNaN(value.valueOf())) continue;
    if (
      extreme == null ||
      (value.valueOf() - extreme.valueOf()) * direction > 0
    ) {
      extreme = value;
    }
  }
  return extreme;
}

function countEqual(values: ReadonlyArray<unknown>, expected: boolean) {
  let count = 0;
  for (const value of values) if (value === expected) count++;
  return count;
}

/**
 * The functions of a table without `aggregationFunctions`. A cell without a number does not count,
 * so the sum of no numbers is null and its cell stays empty.
 */
export const AGGREGATION_FUNCTIONS = {
  sum: {
    apply({ values }) {
      const { total, count } = addNumbers(values);
      return count === 0 ? null : total;
    },
    columnTypes: ["number"],
  },
  avg: {
    apply({ values }) {
      const { total, count } = addNumbers(values);
      return count === 0 ? null : total / count;
    },
    columnTypes: ["number"],
  },
  min: {
    apply: ({ values }) => findExtreme(values, -1),
    columnTypes: ["number", "date", "dateTime"],
  },
  max: {
    apply: ({ values }) => findExtreme(values, 1),
    columnTypes: ["number", "date", "dateTime"],
  },
  size: {
    apply: ({ values }) => values.length,
    valueFormatter: formatCount,
    hasCellUnit: false,
  },
  "size(true)": {
    apply: ({ values }) => countEqual(values, true),
    columnTypes: ["boolean"],
    valueFormatter: formatCount,
    hasCellUnit: false,
  },
  "size(false)": {
    apply: ({ values }) => countEqual(values, false),
    columnTypes: ["boolean"],
    valueFormatter: formatCount,
    hasCellUnit: false,
  },
} as const satisfies Readonly<Record<string, AggregationFunction>>;
