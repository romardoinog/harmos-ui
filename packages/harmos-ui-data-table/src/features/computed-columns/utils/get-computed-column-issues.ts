import { type Table } from "../../../core/table";
import { type ParsedFormula } from "../../formulas/nodes";
import { type FormulaError } from "../../formulas/types";
import checkRowFormula, {
  isCircular,
} from "../../formulas/utils/check-row-formula";
import { isAddressLike, isIdentifier } from "../../formulas/utils/formula-text";
import getFunctionMap from "../../formulas/utils/get-function-map";
import parseFormula from "../../formulas/utils/parse-formula";
import { type ComputedColumn, type ComputedColumnIssue } from "../types";

function getFieldProblem(
  field: string,
  appFields: ReadonlySet<string>,
  isA1: boolean,
): string | null {
  if (!isIdentifier(field)) {
    return "The field needs letters, digits or _, and no digit at the start.";
  }
  if (appFields.has(field)) return `The table has a column ${field} already.`;
  if (isA1 && isAddressLike(field)) return `${field} is the name of a cell.`;
  return null;
}

/** Lists what is wrong with a computed column, before the table uses it. */
export default function getComputedColumnIssues(
  table: Table,
  definition: ComputedColumn,
): ReadonlyArray<ComputedColumnIssue> {
  const { columns, formulaFunctions, formulaA1Notation, disableFormulas } =
    table.store.getProps();
  const isA1 = formulaA1Notation === true && disableFormulas !== true;
  const { field } = definition;
  const issues: Array<ComputedColumnIssue> = [];
  const appFields = new Set(columns.map((column) => column.field));
  const fieldProblem = getFieldProblem(field, appFields, isA1);
  if (fieldProblem != null) {
    issues.push({ code: "field", message: fieldProblem });
  }

  const formulas = new Map<string, ParsedFormula | FormulaError>();
  // The new definition comes last, because it replaces the one with the same field.
  for (const item of [...table.api.getComputedColumns(), definition]) {
    formulas.set(item.field, parseFormula(item.formula, isA1));
  }
  const errors = checkRowFormula(parseFormula(definition.formula, isA1), {
    fields: new Set([...appFields, ...formulas.keys()]),
    functions: getFunctionMap(formulaFunctions),
  });
  for (const { code, message } of errors) issues.push({ code, message });
  if (isCircular(field, formulas)) {
    issues.push({ code: "#CYCLE!", message: "The formula reads itself." });
  }
  return issues;
}
