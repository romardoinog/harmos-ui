import { type BuiltInFilterOperator } from "../types";
import createOperator, { EMPTY_OPERATORS } from "./create-operator";

const DAY_TEXT = /^\d{4}-\d{2}-\d{2}$/;

const MINUTE_MS = 60_000;

function readDate(value: unknown): Date | null {
  if (value == null || value === "") return null;
  let date: Date;
  if (value instanceof Date) date = new Date(value);
  else if (typeof value === "number") date = new Date(value);
  // The browser reads a day without a time in UTC, which is another day in some places.
  else if (DAY_TEXT.test(String(value))) date = new Date(`${value}T00:00`);
  else date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date;
}

function readDay(value: unknown): number | null {
  return readDate(value)?.setHours(0, 0, 0, 0) ?? null;
}

// The input for a time has no seconds. The minutes count from 1970 in UTC, because a local time
// stands for two moments in the hour that repeats when daylight saving time ends.
function readMinute(value: unknown): number | null {
  const date = readDate(value);
  return date == null ? null : Math.floor(date.getTime() / MINUTE_MS);
}

function createDateOperators(
  readTime: (value: unknown) => number | null,
  getValueAsString: (value: unknown) => string,
): ReadonlyArray<BuiltInFilterOperator> {
  function create(
    value: string,
    passes: (time: number, expected: number) => boolean,
  ) {
    return createOperator({
      value,
      readValue: readTime,
      passes(cell, expected) {
        const time = readTime(cell);
        return time != null && passes(time, expected);
      },
      getValueAsString,
    });
  }

  return [
    create("is", (time, expected) => time === expected),
    createOperator({
      value: "not",
      readValue: readTime,
      passes: (cell, expected) => readTime(cell) !== expected,
      getValueAsString,
    }),
    create("after", (time, expected) => time > expected),
    create("onOrAfter", (time, expected) => time >= expected),
    create("before", (time, expected) => time < expected),
    create("onOrBefore", (time, expected) => time <= expected),
    ...EMPTY_OPERATORS,
  ];
}

/** The operators of a date column. They compare whole days. */
export const DATE_OPERATORS = createDateOperators(
  readDay,
  (value) => readDate(value)?.toLocaleDateString() ?? "",
);

/** The operators of a column with a date and a time. They compare whole minutes. */
export const DATE_TIME_OPERATORS = createDateOperators(
  readMinute,
  (value) => readDate(value)?.toLocaleString() ?? "",
);
