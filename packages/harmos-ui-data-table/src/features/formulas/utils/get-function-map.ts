import { type FormulaFunction } from "../types";
import LOGIC_FUNCTIONS from "./logic-functions";
import MATH_FUNCTIONS from "./math-functions";
import { RESERVED_NAMES } from "./parse-reference";
import TEXT_FUNCTIONS from "./text-functions";

/** The functions of a formula by name. */
export type FormulaFunctionMap = ReadonlyMap<string, FormulaFunction>;

/** The built-in functions. An app spreads them into `formulaFunctions` to add its own. */
export const FORMULA_FUNCTIONS: ReadonlyArray<FormulaFunction> = [
  ...MATH_FUNCTIONS,
  ...LOGIC_FUNCTIONS,
  ...TEXT_FUNCTIONS,
];

const FUNCTION_NAME = /^[A-Z_][A-Z0-9_]*$/;

/** Returns the functions by name. Throws for a name that a formula cannot call. */
export default function getFunctionMap(
  functions: ReadonlyArray<FormulaFunction> = FORMULA_FUNCTIONS,
): FormulaFunctionMap {
  const map = new Map<string, FormulaFunction>();
  for (const definition of functions) {
    const { functionName } = definition;
    if (RESERVED_NAMES.has(functionName.toUpperCase())) {
      throw new Error(
        `\`${functionName}\` belongs to the formula language. Give the function another name.`,
      );
    }
    if (!FUNCTION_NAME.test(functionName)) {
      throw new Error(
        `The function name \`${functionName}\` can only have capital letters, digits and "_".`,
      );
    }
    map.set(functionName, definition);
  }
  return map;
}
