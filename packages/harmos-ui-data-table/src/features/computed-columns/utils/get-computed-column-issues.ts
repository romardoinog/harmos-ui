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
): ComputedColumnIssue | null {
  const code = "field";
  if (!isIdentifier(field)) {
    const message =
      "The field needs letters, digits or _, and no digit at the start.";
    return { code, message, reason: { name: "fieldShape" } };
  }
  if (appFields.has(field)) {
    const message = `The table has a column ${field} already.`;
    return { code, message, reason: { name: "fieldTaken", field } };
  }
  if (isA1 && isAddressLike(field)) {
    const message = `${field} is the name of a cell.`;
    return { code, message, reason: { name: "fieldIsCell", field } };
  }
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
  if (fieldProblem != null) issues.push(fieldProblem);

  const formulas = new Map<string, ParsedFormula | FormulaError>();
  // The new definition comes last, because it replaces the one with the same field.
  for (const item of [...table.api.getComputedColumns(), definition]) {
    formulas.set(item.field, parseFormula(item.formula, isA1));
  }
  const errors = checkRowFormula(parseFormula(definition.formula, isA1), {
    fields: new Set([...appFields, ...formulas.keys()]),
    functions: getFunctionMap(formulaFunctions),
  });
  // The rest keeps `reason` only on an error that has one.
  for (const { kind, ...issue } of errors) issues.push(issue);
  if (isCircular(field, formulas)) {
    const message = "The formula reads itself.";
    issues.push({ code: "#CYCLE!", message, reason: { name: "readsItself" } });
  }
  return issues;
}
