import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import { type CellCoordinates } from "../types";
import { getCellCopyText } from "./get-copy-text";
import parsePastedValue from "./parse-pasted-value";
import runPasteStep, { type RowValues, saveRowValues } from "./run-paste-step";

/** One cell that takes the value of another one. */
export interface FillCell {
  from: CellCoordinates;
  to: CellCoordinates;
}

/** Returns the value for a cell, in an object to tell an empty value from no value. */
function getFillValue(table: Table, { from, to }: FillCell) {
  const { api, store } = table;
  const column = api.getColumn(to.field);
  const row = api.getRow(to.id);
  if (column == null || row == null) return null;

  if (
    column.allowFormulas === true &&
    store.getProps().disableFormulas !== true
  ) {
    const formula = api.getFormulaResult(from.id, from.field);
    if (formula != null) {
      return { value: api.shiftFormula(formula.source, from, to) };
    }
  }
  if (from.field === to.field && column.pastedValueParser == null) {
    if (column.valueSetter != null) {
      return { value: api.getCellValue(from.id, from.field) };
    }
    // Without a setter, the save writes `row[field]`, so the value comes from there too.
    const sourceRow = api.getRow(from.id);
    if (sourceRow == null) return null;
    const value: unknown = Reflect.get(sourceRow, from.field);
    return { value };
  }
  const text = getCellCopyText(table, from, true);
  return parsePastedValue(table, column, { id: to.id, row, origin: to }, text);
}

function getRowValues(table: Table, cells: ReadonlyArray<FillCell>): RowValues {
  const values = new Map<RowId, Record<string, unknown>>();
  for (const cell of cells) {
    const { id, field } = cell.to;
    const filled = getFillValue(table, cell);
    if (filled == null) continue;
    const rowValues = values.get(id) ?? {};
    rowValues[field] = filled.value;
    values.set(id, rowValues);
  }
  return values;
}

/**
 * Copies values into other cells. It has the two events of a paste, so an undo takes the whole
 * fill back. Returns false if no cell can change.
 */
export default function runFill(
  table: Table,
  cells: ReadonlyArray<FillCell>,
): boolean {
  const editable = cells.filter(({ to }) =>
    table.api.isCellEditable(to.id, to.field),
  );
  if (editable.length === 0) return false;
  const data = editable.map(({ from }) => [getCellCopyText(table, from, true)]);
  void runPasteStep(table, data, (result) =>
    saveRowValues(table, getRowValues(table, editable), result),
  );
  return true;
}
