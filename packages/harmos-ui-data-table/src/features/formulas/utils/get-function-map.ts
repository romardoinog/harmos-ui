import { type FormulaFunction } from "../types";
import checkFunctionNames from "./check-function-names";
import LOGIC_FUNCTIONS from "./logic-functions";
import MATH_FUNCTIONS from "./math-functions";
import TEXT_FUNCTIONS from "./text-functions";

/** The functions of a formula by name. */
export type FormulaFunctionMap = ReadonlyMap<string, FormulaFunction>;

/** The built-in functions. An app spreads them into `formulaFunctions` to add its own. */
export const FORMULA_FUNCTIONS: ReadonlyArray<FormulaFunction> = [
  ...MATH_FUNCTIONS,
  ...LOGIC_FUNCTIONS,
  ...TEXT_FUNCTIONS,
];

/** Returns the functions by name. Throws for a name that a formula cannot call. */
export default function getFunctionMap(
  functions: ReadonlyArray<FormulaFunction> = FORMULA_FUNCTIONS,
): FormulaFunctionMap {
  checkFunctionNames(functions);
  const map = new Map<string, FormulaFunction>();
  for (const definition of functions) {
    map.set(definition.functionName, definition);
  }
  return map;
}
