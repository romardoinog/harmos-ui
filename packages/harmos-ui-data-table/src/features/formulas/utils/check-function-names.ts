import { type FormulaFunction } from "../types";
import RESERVED_NAMES from "./reserved-names";

const FUNCTION_NAME = /^[A-Z_][A-Z0-9_]*$/;

/**
 * Throws for a function with a name that a formula cannot call. The check needs no parser, so a
 * table runs it before the code of the formulas has loaded.
 */
export default function checkFunctionNames(
  functions: ReadonlyArray<FormulaFunction>,
) {
  for (const { functionName } of functions) {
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
  }
}
