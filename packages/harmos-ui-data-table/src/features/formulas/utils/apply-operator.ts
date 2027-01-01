import { type BinaryOperator } from "../nodes";
import { type FormulaError, type FormulaScalar } from "../types";
import {
  compareValues,
  createFormulaError,
  isFormulaError,
  toFinite,
  toNumber,
  toText,
} from "./formula-values";

const DAY_MS = 86_400_000;

/** The most characters that a cell of an Excel file can hold. */
const MAX_TEXT_LENGTH = 32_767;

/** Raises a number to a power. A result without a value is an error. */
export function raiseToPower(
  base: number,
  exponent: number,
): number | FormulaError {
  if (base === 0 && exponent < 0) {
    return createFormulaError("#DIV/0!", "0 has no negative power.", {
      name: "zeroNegativePower",
    });
  }
  return base ** exponent;
}

/** Moves a date by days. Whole days keep the time, also when the clock changes in between. */
function moveDate(date: Date, days: number) {
  const moved = new Date(date);
  const wholeDays = Math.trunc(days);
  moved.setDate(moved.getDate() + wholeDays);
  moved.setTime(moved.getTime() + (days - wholeDays) * DAY_MS);
  return moved;
}

/** A date plus or minus a number stays a date. Null for every other pair. */
function calculateDate(
  operator: BinaryOperator,
  left: FormulaScalar,
  right: FormulaScalar,
): Date | null {
  if (operator === "+" && left instanceof Date && typeof right === "number") {
    return moveDate(left, right);
  }
  if (operator === "+" && typeof left === "number" && right instanceof Date) {
    return moveDate(right, left);
  }
  if (operator === "-" && left instanceof Date && typeof right === "number") {
    return moveDate(left, -right);
  }
  return null;
}

function calculate(
  operator: "+" | "-" | "*" | "/" | "^",
  left: number,
  right: number,
): number | FormulaError {
  switch (operator) {
    case "+":
      return left + right;
    case "-":
      return left - right;
    case "*":
      return left * right;
    case "/":
      if (right !== 0) return left / right;
      return createFormulaError("#DIV/0!", "The formula divides by 0.", {
        name: "divideByZero",
      });
    case "^":
      return raiseToPower(left, right);
  }
}

/** Joins two texts. A chain of formulas can double a text until it no longer fits in the memory. */
export function joinTexts(left: string, right: string): string | FormulaError {
  if (left.length + right.length <= MAX_TEXT_LENGTH) return left + right;
  return createFormulaError(
    "#VALUE!",
    `The text is longer than ${MAX_TEXT_LENGTH} characters.`,
    { name: "textTooLong", max: MAX_TEXT_LENGTH },
  );
}

/** Joins two values with an operator. A text that is not a number makes a `#VALUE!`. */
export default function applyOperator(
  operator: BinaryOperator,
  left: FormulaScalar,
  right: FormulaScalar,
): FormulaScalar | FormulaError {
  switch (operator) {
    case "&":
      return joinTexts(toText(left), toText(right));
    case "=":
      return compareValues(left, right) === 0;
    case "<>":
      return compareValues(left, right) !== 0;
    case "<":
      return compareValues(left, right) < 0;
    case "<=":
      return compareValues(left, right) <= 0;
    case ">":
      return compareValues(left, right) > 0;
    case ">=":
      return compareValues(left, right) >= 0;
    default: {
      const date = calculateDate(operator, left, right);
      if (date != null) return toFinite(date);
      const a = toNumber(left);
      if (isFormulaError(a)) return a;
      const b = toNumber(right);
      return isFormulaError(b) ? b : toFinite(calculate(operator, a, b));
    }
  }
}
