import {
  type FormulaArgument,
  type FormulaContext,
  type FormulaError,
  type FormulaFunction,
  type FormulaRange,
  type FormulaScalar,
} from "../types";
import { raiseToPower } from "./apply-operator";
import {
  compareValues,
  createFormulaError,
  isFormulaError,
  isFormulaRange,
} from "./formula-values";
import { readNumberArgument } from "./read-arguments";

/** A date counts as a number, and `MIN` and `MAX` return it as a date again. */
type Quantity = number | Date;

function isQuantity(value: unknown): value is Quantity {
  return typeof value === "number" || value instanceof Date;
}

/** Lists the values of the arguments, also the ones inside of a range. Stops at an error. */
function listValues(
  args: ReadonlyArray<FormulaArgument>,
): Array<FormulaScalar> | FormulaError {
  const list: Array<FormulaScalar> = [];
  for (const argument of args) {
    const values = isFormulaRange(argument) ? argument.values : [argument];
    for (const value of values) {
      if (isFormulaError(value)) return value;
      list.push(value);
    }
  }
  return list;
}

/** Lists the numbers of the arguments. A range skips its texts, and a lone text is an error. */
function listNumbers(
  args: ReadonlyArray<FormulaArgument>,
  context: FormulaContext,
): Array<Quantity> | FormulaError {
  const list: Array<Quantity> = [];
  for (const argument of args) {
    if (isFormulaRange(argument)) {
      for (const value of argument.values) {
        if (isFormulaError(value)) return value;
        if (isQuantity(value)) list.push(value);
      }
    } else if (isQuantity(argument)) {
      list.push(argument);
    } else if (argument !== null) {
      const value = readNumberArgument(argument, context);
      if (isFormulaError(value)) return value;
      list.push(value);
    }
  }
  return list;
}

function getTotal(
  args: ReadonlyArray<FormulaArgument>,
  context: FormulaContext,
): { total: number; count: number } | FormulaError {
  const list = listNumbers(args, context);
  if (isFormulaError(list)) return list;
  let total = 0;
  for (const item of list) {
    const value = context.toNumber(item);
    if (isFormulaError(value)) return value;
    total += value;
  }
  return { total, count: list.length };
}

/** Returns the smallest value with the direction 1, and the biggest one with -1. */
function findLimit(
  args: ReadonlyArray<FormulaArgument>,
  context: FormulaContext,
  direction: 1 | -1,
): FormulaScalar | FormulaError {
  const list = listNumbers(args, context);
  if (isFormulaError(list)) return list;
  let limit: Quantity | null = null;
  for (const value of list) {
    if (limit === null || compareValues(value, limit) * direction < 0) {
      limit = value;
    }
  }
  return limit ?? 0;
}

/** Moves the decimal point without the errors of a multiplication: `1.005` by 2 is `100.5`. */
function movePoint(value: number, digits: number) {
  const [digitsText = "0", exponent = "0"] = String(value).split("e");
  return Number(`${digitsText}e${Number(exponent) + digits}`);
}

/** Rounds a half away from 0, in the way of a spreadsheet. */
function round(value: number, digits: number) {
  const places = Math.trunc(digits);
  const rounded = Math.round(movePoint(Math.abs(value), places));
  return Math.sign(value) * movePoint(rounded, -places);
}

/** Creates a function of one or two numbers. */
function createNumberFunction(
  definition: Pick<
    FormulaFunction,
    "functionName" | "minArgs" | "maxArgs" | "signature" | "description"
  >,
  compute: (first: number, second: number) => number | FormulaError,
): FormulaFunction {
  return {
    ...definition,
    apply: ([first, second], context) => {
      const a = readNumberArgument(first, context);
      if (isFormulaError(a)) return a;
      const b = readNumberArgument(second, context);
      return isFormulaError(b) ? b : compute(a, b);
    },
  };
}

/**
 * Creates a function of any number of values and ranges. It keeps its result for a lone range,
 * because each row can need the same total, for example `price / SUM(COLUMN_VALUES("price"))`.
 */
function createRangeFunction(
  definition: Pick<
    FormulaFunction,
    "functionName" | "signature" | "description"
  >,
  compute: FormulaFunction["apply"],
): FormulaFunction {
  const results = new WeakMap<FormulaRange, FormulaScalar | FormulaError>();
  return {
    ...definition,
    minArgs: 1,
    maxArgs: null,
    acceptsRanges: true,
    apply: (args, context) => {
      const [range] = args;
      if (args.length !== 1 || !isFormulaRange(range)) {
        return compute(args, context);
      }
      const known = results.get(range);
      if (known !== undefined) return known;
      const result = compute(args, context);
      results.set(range, result);
      return result;
    },
  };
}

/** The built-in functions that count and calculate. */
const MATH_FUNCTIONS: ReadonlyArray<FormulaFunction> = [
  createRangeFunction(
    {
      functionName: "SUM",
      signature: "SUM(value, …)",
      description: "Adds the numbers.",
    },
    (args, context) => {
      const result = getTotal(args, context);
      return isFormulaError(result) ? result : result.total;
    },
  ),
  createRangeFunction(
    {
      functionName: "AVERAGE",
      signature: "AVERAGE(value, …)",
      description: "Returns the average of the numbers.",
    },
    (args, context) => {
      const result = getTotal(args, context);
      if (isFormulaError(result)) return result;
      if (result.count > 0) return result.total / result.count;
      return createFormulaError("#DIV/0!", "There is no number to average.", {
        name: "noNumbers",
      });
    },
  ),
  createRangeFunction(
    {
      functionName: "MIN",
      signature: "MIN(value, …)",
      description: "Returns the smallest number.",
    },
    (args, context) => findLimit(args, context, 1),
  ),
  createRangeFunction(
    {
      functionName: "MAX",
      signature: "MAX(value, …)",
      description: "Returns the biggest number.",
    },
    (args, context) => findLimit(args, context, -1),
  ),
  createRangeFunction(
    {
      functionName: "COUNT",
      signature: "COUNT(value, …)",
      description: "Counts the numbers and dates.",
    },
    (args) => {
      const list = listValues(args);
      return isFormulaError(list) ? list : list.filter(isQuantity).length;
    },
  ),
  createRangeFunction(
    {
      functionName: "COUNTA",
      signature: "COUNTA(value, …)",
      description: "Counts the values that are not empty.",
    },
    (args, context) => {
      const list = listValues(args);
      if (isFormulaError(list)) return list;
      return list.filter((value) => !context.isEmpty(value)).length;
    },
  ),
  createNumberFunction(
    {
      functionName: "ROUND",
      minArgs: 1,
      maxArgs: 2,
      signature: "ROUND(value, digits)",
      description: "Rounds a number to a number of digits.",
    },
    round,
  ),
  createNumberFunction(
    {
      functionName: "ABS",
      minArgs: 1,
      maxArgs: 1,
      signature: "ABS(value)",
      description: "Returns a number without its sign.",
    },
    Math.abs,
  ),
  createNumberFunction(
    {
      functionName: "MOD",
      minArgs: 2,
      maxArgs: 2,
      signature: "MOD(value, divisor)",
      description: "Returns what a division leaves over.",
    },
    (value, divisor) => {
      if (divisor === 0) {
        return createFormulaError("#DIV/0!", "The formula divides by 0.", {
          name: "divideByZero",
        });
      }
      // The result takes the sign of the divisor, unlike `%`.
      return value - divisor * Math.floor(value / divisor);
    },
  ),
  createNumberFunction(
    {
      functionName: "POWER",
      minArgs: 2,
      maxArgs: 2,
      signature: "POWER(base, exponent)",
      description: "Raises a number to a power.",
    },
    raiseToPower,
  ),
];

export default MATH_FUNCTIONS;
