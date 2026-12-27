import { type Table } from "../../../core/table";
import { type ColumnState, type ColumnType } from "../../../types/column";
import {
  type LocatedReference,
  type ParsedFormula,
} from "../../formulas/nodes";
import { type FormulaFunction } from "../../formulas/types";
import {
  replaceSpans,
  type TextChange,
} from "../../formulas/utils/formula-text";
import { isFormulaError } from "../../formulas/utils/formula-values";
import { FORMULA_FUNCTIONS } from "../../formulas/utils/get-function-map";
import selectFormulaDefinitions from "../../formulas/utils/select-formula-definitions";
import { type RowId } from "../../rows/types";
import createReferencePrinter, {
  MISSING_REFERENCE,
} from "./create-reference-printer";
import { type ExportData } from "./get-export-data";

/** The longest formula that Excel accepts. */
const MAX_FORMULA_LENGTH = 8192;

/** A file needs this prefix for a function that is newer than its format. */
const NEW_FUNCTIONS: ReadonlyMap<string, string> = new Map([
  ["CONCAT", "_xlfn.CONCAT"],
]);

/** Excel does not know a function of the app, also if it has the name of a built-in one. */
const BUILT_IN_FUNCTIONS: ReadonlySet<FormulaFunction | null> = new Set(
  FORMULA_FUNCTIONS,
);

/** The types whose shown text can differ from what the sheet shows for the same value. */
const TYPES_WITH_LOOK: ReadonlySet<ColumnType> = new Set([
  "number",
  "date",
  "dateTime",
  "boolean",
]);

/** The formula of a cell for the sheet. */
export interface SheetFormula {
  /** Without the `=` at the start. */
  text: string;
  /** Whether it reads a cell outside of the export, so its last result does not count. */
  isBroken: boolean;
}

/** Creates the function that writes a formula for the sheet. Null if the sheet needs the value. */
export default function createFormulaWriter(
  table: Table,
  data: ExportData,
  rowsAbove: number,
): (id: RowId, column: ColumnState) => SheetFormula | null {
  const { functions, parse } = selectFormulaDefinitions(table);
  const { byField } = table.selectors.columns();
  const printReference = createReferencePrinter(table, data, rowsAbove);

  /** Whether `FORMATTED(…)` reads a text that a plain reference would not give. */
  function needsShownText({ reference, isFormatted }: LocatedReference) {
    if (!isFormatted) return false;
    let field: string | null = null;
    if (reference.kind === "field") field = reference.field;
    else if (reference.kind === "cell" && reference.column.by === "field") {
      field = reference.column.field;
    }
    const column = byField.get(field ?? "");
    return column == null || TYPES_WITH_LOOK.has(column.type);
  }

  function canExport({ calls, references }: ParsedFormula) {
    const isKnown = calls.every(({ functionName }) =>
      BUILT_IN_FUNCTIONS.has(functions.get(functionName) ?? null),
    );
    return isKnown && !references.some(needsShownText);
  }

  return (id, { field, allowFormulas }) => {
    // A computed column has no formula in its cells, and exports its values.
    if (allowFormulas !== true) return null;
    const result = table.api.getFormulaResult(id, field);
    if (result == null) return null;
    const parsed = parse(result.source);
    if (isFormulaError(parsed) || !canExport(parsed)) return null;
    if (isFormulaError(result.value) && result.value.code === "#CYCLE!") {
      return null;
    }
    const changes: Array<TextChange> = [];
    let isBroken = false;
    for (const { reference, outer } of parsed.references) {
      const text = printReference(reference, { id, field });
      if (text === MISSING_REFERENCE) isBroken = true;
      changes.push({ start: outer.start, end: outer.end, text });
    }
    for (const call of parsed.calls) {
      const { functionName, argCount, argsEnd } = call;
      const text = NEW_FUNCTIONS.get(functionName) ?? functionName;
      changes.push({ start: call.start, end: call.end, text });
      // Excel refuses a ROUND without its number of digits.
      if (functionName === "ROUND" && argCount === 1) {
        changes.push({ start: argsEnd, end: argsEnd, text: ",0" });
      }
    }
    changes.sort((a, b) => a.start - b.start);
    const text = replaceSpans(result.source, changes).trim().slice(1);
    return text.length > MAX_FORMULA_LENGTH ? null : { text, isBroken };
  };
}
