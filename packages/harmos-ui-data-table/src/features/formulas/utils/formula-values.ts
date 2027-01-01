import {
  type FormulaError,
  type FormulaErrorCode,
  type FormulaErrorReason,
  type FormulaRange,
  type FormulaScalar,
} from "../types";
import toDateSerial from "./to-date-serial";

// The second `\d*` needs the dot. Without it, a long run of digits could split in every way.
const NUMBER_TEXT = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i;

/** Creates the value of a cell that failed. */
export function createFormulaError(
  code: FormulaErrorCode,
  message: string,
  reason?: FormulaErrorReason,
): FormulaError {
  // No `reason` key at all, so a spread of the error adds no `reason: undefined`.
  if (reason == null) return { kind: "error", code, message };
  return { kind: "error", code, message, reason };
}

function readKind(value: unknown): unknown {
  const isObject = typeof value === "object" && value !== null;
  return isObject && "kind" in value ? value.kind : null;
}

/** Says if the value of a cell or an argument is a formula error. */
export function isFormulaError(value: unknown): value is FormulaError {
  return readKind(value) === "error";
}

/** Says if an argument is a range of cells. */
export function isFormulaRange(value: unknown): value is FormulaRange {
  return readKind(value) === "range";
}

/** Turns a value into a number. An empty cell is 0, and a date is its number of days. */
export function toNumber(value: FormulaScalar): number | FormulaError {
  if (typeof value === "number") return value;
  if (value === null) return 0;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (value instanceof Date) return toDateSerial(value);
  const text = value.trim();
  if (NUMBER_TEXT.test(text)) return Number(text);
  return createFormulaError("#VALUE!", `"${value}" is not a number.`, {
    name: "notNumber",
    value,
  });
}

function padNumber(value: number) {
  return String(value).padStart(2, "0");
}

/** Writes a date as `2026-01-15`, and with its time if it is not midnight. */
function dateToText(date: Date) {
  if (Number.isNaN(date.getTime())) return "";
  const day = `${date.getFullYear()}-${padNumber(date.getMonth() + 1)}-${padNumber(date.getDate())}`;
  const time = `${padNumber(date.getHours())}:${padNumber(date.getMinutes())}`;
  return time === "00:00" ? day : `${day} ${time}`;
}

/** Turns a value into a text. An empty cell is an empty text. */
export function toText(value: FormulaScalar): string {
  if (value === null) return "";
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  return value instanceof Date ? dateToText(value) : String(value);
}

/** Turns a value into a boolean. Every number except 0 is true. */
export function toBoolean(value: FormulaScalar): boolean | FormulaError {
  if (typeof value === "boolean") return value;
  if (value === null) return false;
  if (typeof value === "number") return value !== 0;
  if (typeof value === "string") {
    const text = value.trim().toUpperCase();
    if (text === "TRUE") return true;
    if (text === "FALSE") return false;
  }
  const shown = toText(value);
  return createFormulaError("#VALUE!", `"${shown}" is not TRUE or FALSE.`, {
    name: "notBoolean",
    value: shown,
  });
}

/** Says if a cell shows nothing. */
export function isEmpty(value: FormulaScalar): boolean {
  return value === null || value === "";
}

/** Puts an empty cell on the level of what it is compared with. */
function fillEmpty(value: FormulaScalar, other: FormulaScalar) {
  if (value !== null) return value;
  if (typeof other === "string") return "";
  return typeof other === "boolean" ? false : 0;
}

/** Sorts the kinds of values in the way of a spreadsheet: numbers, texts, booleans. */
function toComparable(value: string | number | boolean | Date) {
  if (typeof value === "string") return { rank: 1, key: value.toLowerCase() };
  if (typeof value === "boolean") return { rank: 2, key: value ? 1 : 0 };
  return {
    rank: 0,
    key: value instanceof Date ? toDateSerial(value) : value,
  };
}

/** Compares two values. Less than 0 puts the first one before the second one. */
export function compareValues(a: FormulaScalar, b: FormulaScalar): number {
  const left = toComparable(fillEmpty(a, b));
  const right = toComparable(fillEmpty(b, a));
  if (left.rank !== right.rank) return left.rank - right.rank;
  if (left.key === right.key) return 0;
  return left.key < right.key ? -1 : 1;
}

/**
 * Turns `NaN`, `Infinity` and a date that does not exist into an error, so no later step joins or
 * compares them.
 */
export function toFinite(
  value: FormulaScalar | FormulaError,
): FormulaScalar | FormulaError {
  const number = value instanceof Date ? value.getTime() : value;
  if (typeof number !== "number" || Number.isFinite(number)) return value;
  return createFormulaError("#VALUE!", "The result is not a number.", {
    name: "resultNotNumber",
  });
}

/** Turns the value of a cell of the app into one that a formula can use. */
export function toScalar(value: unknown): FormulaScalar | FormulaError {
  if (value === null || value === undefined) return null;
  if (
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean" ||
    value instanceof Date ||
    isFormulaError(value)
  ) {
    return value;
  }
  return typeof value === "bigint" ? Number(value) : String(value);
}
