import { type ComputedColumn } from "../../computed-columns/types";
import { type FormulaError, type FormulaScalar } from "../types";
import { createFormulaError, isFormulaError, toText } from "./formula-values";

function hasType(value: FormulaScalar, type: ComputedColumn["type"]) {
  if (type === "number") return typeof value === "number";
  if (type === "boolean") return typeof value === "boolean";
  return value instanceof Date;
}

/** Gives the result of a computed column the type of the column. Every value fits in a text. */
export default function toComputedValue(
  value: FormulaScalar | FormulaError,
  type: ComputedColumn["type"],
): FormulaScalar | FormulaError {
  if (value === null || isFormulaError(value)) return value;
  if (type === "string") return toText(value);
  if (hasType(value, type)) return value;
  return createFormulaError("#VALUE!", `The result is not a ${type}.`, {
    name: "resultNotType",
    type,
  });
}
