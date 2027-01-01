import {
  type FormulaArgument,
  type FormulaContext,
  type FormulaError,
  type FormulaFunction,
} from "../types";
import { joinTexts } from "./apply-operator";
import { createFormulaError, isFormulaError } from "./formula-values";
import { readNumberArgument, readTextArgument } from "./read-arguments";

/** Joins every argument as a text. */
function joinArguments(
  args: ReadonlyArray<FormulaArgument>,
  context: FormulaContext,
): string | FormulaError {
  let joined = "";
  for (const argument of args) {
    const text = readTextArgument(argument, context);
    if (isFormulaError(text)) return text;
    const longer = joinTexts(joined, text);
    if (isFormulaError(longer)) return longer;
    joined = longer;
  }
  return joined;
}

/** Creates a function of one text. */
function createTextFunction(
  functionName: string,
  description: string,
  compute: (text: string) => string | number,
): FormulaFunction {
  return {
    functionName,
    minArgs: 1,
    maxArgs: 1,
    signature: `${functionName}(text)`,
    description,
    apply: ([value], context) => {
      const text = readTextArgument(value, context);
      return isFormulaError(text) ? text : compute(text);
    },
  };
}

/** Creates a function that cuts a number of characters from one side. */
function createSliceFunction(
  functionName: string,
  description: string,
  slice: (text: string, count: number) => string,
): FormulaFunction {
  return {
    functionName,
    minArgs: 1,
    maxArgs: 2,
    signature: `${functionName}(text, count)`,
    description,
    apply: ([value, countArgument], context) => {
      const text = readTextArgument(value, context);
      if (isFormulaError(text)) return text;
      const count = readNumberArgument(countArgument, context, 1);
      if (isFormulaError(count)) return count;
      if (count >= 0) return slice(text, Math.trunc(count));
      return createFormulaError("#VALUE!", "The count is less than 0.", {
        name: "negativeCount",
      });
    },
  };
}

const CONCAT: FormulaFunction = {
  functionName: "CONCAT",
  minArgs: 1,
  maxArgs: null,
  signature: "CONCAT(value, …)",
  description: "Joins the values to one text.",
  apply: joinArguments,
};

/** The built-in functions for texts. */
const TEXT_FUNCTIONS: ReadonlyArray<FormulaFunction> = [
  CONCAT,
  {
    ...CONCAT,
    functionName: "CONCATENATE",
    signature: "CONCATENATE(value, …)",
  },
  createTextFunction("LEN", "Counts the characters.", (text) => text.length),
  createTextFunction("UPPER", "Writes a text in capital letters.", (text) =>
    text.toUpperCase(),
  ),
  createTextFunction("LOWER", "Writes a text in small letters.", (text) =>
    text.toLowerCase(),
  ),
  createTextFunction("TRIM", "Removes the spaces that are too many.", (text) =>
    text.trim().replace(/ +/g, " "),
  ),
  createSliceFunction("LEFT", "Returns the start of a text.", (text, count) =>
    text.slice(0, count),
  ),
  createSliceFunction("RIGHT", "Returns the end of a text.", (text, count) =>
    count === 0 ? "" : text.slice(-count),
  ),
];

export default TEXT_FUNCTIONS;
