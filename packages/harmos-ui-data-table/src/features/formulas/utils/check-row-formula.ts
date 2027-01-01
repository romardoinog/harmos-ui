import { type ParsedFormula } from "../nodes";
import { type FormulaError } from "../types";
import { getCallError } from "./evaluate-formula";
import { createFormulaError, isFormulaError } from "./formula-values";
import { type FormulaFunctionMap } from "./get-function-map";

/**
 * Lists the mistakes of a formula that can read only its own row. It needs no row, so it finds
 * them before the table shows a value.
 */
export default function checkRowFormula(
  parsed: ParsedFormula | FormulaError,
  options: { fields: ReadonlySet<string>; functions: FormulaFunctionMap },
): ReadonlyArray<FormulaError> {
  if (isFormulaError(parsed)) return [parsed];
  const errors: Array<FormulaError> = [];
  for (const { functionName, argCount } of parsed.calls) {
    const error = getCallError(options.functions, functionName, argCount);
    if (error != null) errors.push(error);
  }
  for (const { reference } of parsed.references) {
    if (reference.kind !== "field") {
      errors.push(
        createFormulaError("#REF!", "The formula can only read its own row.", {
          name: "otherRow",
        }),
      );
    } else if (!options.fields.has(reference.field)) {
      const { field } = reference;
      errors.push(
        createFormulaError("#REF!", `There is no column ${field}.`, {
          name: "noColumn",
          field,
        }),
      );
    }
  }
  return errors;
}

/** Says if a formula reads its own column, directly or through others. Each branch counts. */
export function isCircular(
  field: string,
  formulas: ReadonlyMap<string, ParsedFormula | FormulaError>,
): boolean {
  const seen = new Set<string>();
  const open = [field];
  for (let current = open.pop(); current != null; current = open.pop()) {
    const parsed = formulas.get(current);
    if (parsed == null || isFormulaError(parsed)) continue;
    for (const { reference } of parsed.references) {
      if (reference.kind !== "field") continue;
      if (reference.field === field) return true;
      if (seen.has(reference.field)) continue;
      seen.add(reference.field);
      open.push(reference.field);
    }
  }
  return false;
}
