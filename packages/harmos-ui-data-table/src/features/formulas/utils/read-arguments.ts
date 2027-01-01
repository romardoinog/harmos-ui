import {
  type FormulaArgument,
  type FormulaContext,
  type FormulaError,
  type FormulaScalar,
} from "../types";
import {
  createFormulaError,
  isFormulaError,
  isFormulaRange,
} from "./formula-values";

/** Returns an argument that must be one value. A missing one is null. */
export function readScalarArgument(
  argument: FormulaArgument | undefined,
): FormulaScalar | FormulaError {
  if (argument === undefined) return null;
  if (!isFormulaRange(argument)) return argument;
  return createFormulaError(
    "#VALUE!",
    "A range only fits in a function that takes one, for example SUM.",
    { name: "rangeAsValue" },
  );
}

/** Returns an argument as a number, or the fallback if the formula leaves it out. */
export function readNumberArgument(
  argument: FormulaArgument | undefined,
  context: FormulaContext,
  fallback = 0,
): number | FormulaError {
  if (argument === undefined) return fallback;
  const value = readScalarArgument(argument);
  return isFormulaError(value) ? value : context.toNumber(value);
}

/** Returns an argument as a text. */
export function readTextArgument(
  argument: FormulaArgument | undefined,
  context: FormulaContext,
): string | FormulaError {
  const value = readScalarArgument(argument);
  return isFormulaError(value) ? value : context.toText(value);
}
