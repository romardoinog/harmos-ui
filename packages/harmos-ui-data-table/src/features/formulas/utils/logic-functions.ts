import {
  type FormulaArgument,
  type FormulaContext,
  type FormulaError,
  type FormulaFunction,
} from "../types";
import createLazyFunction, { type LazyArgument } from "./create-lazy-function";
import { isFormulaError } from "./formula-values";
import { readScalarArgument } from "./read-arguments";

function readBoolean(
  argument: FormulaArgument | undefined,
  context: FormulaContext,
): boolean | FormulaError {
  const value = readScalarArgument(argument);
  return isFormulaError(value) ? value : context.toBoolean(value);
}

/** Returns the first argument that decides the result. The ones after it are not computed. */
function findBoolean(
  args: ReadonlyArray<LazyArgument>,
  context: FormulaContext,
  wanted: boolean,
): boolean | FormulaError {
  for (const argument of args) {
    const value = readBoolean(argument(), context);
    if (isFormulaError(value) || value === wanted) return value;
  }
  return !wanted;
}

/** The built-in functions that decide something. */
const LOGIC_FUNCTIONS: ReadonlyArray<FormulaFunction> = [
  createLazyFunction({
    functionName: "IF",
    minArgs: 2,
    maxArgs: 3,
    signature: "IF(condition, value, otherwise)",
    description: "Returns one of two values.",
    applyLazy: ([condition, value, otherwise], context) => {
      const isTrue = readBoolean(condition?.(), context);
      if (isFormulaError(isTrue)) return isTrue;
      if (isTrue) return readScalarArgument(value?.());
      return otherwise == null ? false : readScalarArgument(otherwise());
    },
  }),
  createLazyFunction({
    functionName: "AND",
    minArgs: 1,
    maxArgs: null,
    signature: "AND(condition, …)",
    description: "Returns TRUE if every condition is true.",
    applyLazy: (args, context) => findBoolean(args, context, false),
  }),
  createLazyFunction({
    functionName: "OR",
    minArgs: 1,
    maxArgs: null,
    signature: "OR(condition, …)",
    description: "Returns TRUE if at least one condition is true.",
    applyLazy: (args, context) => findBoolean(args, context, true),
  }),
  {
    functionName: "NOT",
    minArgs: 1,
    maxArgs: 1,
    signature: "NOT(condition)",
    description: "Turns TRUE into FALSE and FALSE into TRUE.",
    apply: ([value], context) => {
      const isTrue = readBoolean(value, context);
      return isFormulaError(isTrue) ? isTrue : !isTrue;
    },
  },
  createLazyFunction({
    functionName: "IFERROR",
    minArgs: 2,
    maxArgs: 2,
    acceptsErrors: true,
    signature: "IFERROR(value, fallback)",
    description: "Returns the fallback if the value is an error.",
    applyLazy: ([value, fallback]) => {
      const result = readScalarArgument(value?.());
      return isFormulaError(result) ? readScalarArgument(fallback?.()) : result;
    },
  }),
  {
    functionName: "ISBLANK",
    minArgs: 1,
    maxArgs: 1,
    signature: "ISBLANK(value)",
    description: "Returns TRUE for an empty cell.",
    apply: ([value], context) => {
      const scalar = readScalarArgument(value);
      return isFormulaError(scalar) ? scalar : context.isEmpty(scalar);
    },
  },
];

export default LOGIC_FUNCTIONS;
