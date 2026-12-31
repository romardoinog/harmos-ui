import { type Table } from "../../../core/table";
import { type ColumnState } from "../../../types/column";
import isSameValue from "../../editing/utils/is-same-value";
import { type RowId } from "../../rows/types";

/** The changed values of one row, by field. Another key of the row counts as a field too. */
export interface RowChange {
  id: RowId;
  before: Readonly<Record<string, unknown>>;
  after: Readonly<Record<string, unknown>>;
}

/** Whether a column writes its value somewhere else, and also reads it from there. */
export function hasOwnPlace(column: ColumnState | null): boolean {
  return column?.valueSetter != null && column.valueGetter != null;
}

/** Reads what a save must write to bring a field back. */
export function readField(table: Table, row: object, field: string): unknown {
  const value: unknown = Reflect.get(row, field);
  const column = table.api.getColumn(field);
  if (column?.valueGetter == null || !hasOwnPlace(column)) return value;
  return column.valueGetter(value, row, column, table.api);
}

/** Compares two versions of a row. Null if nothing changed. */
export default function getRowChange(
  table: Table,
  id: RowId,
  oldRow: object,
  newRow: object,
): RowChange | null {
  const fields = new Set([...Object.keys(oldRow), ...Object.keys(newRow)]);
  for (const column of table.api.getAllColumns()) {
    if (hasOwnPlace(column)) fields.add(column.field);
  }
  const before: Record<string, unknown> = {};
  const after: Record<string, unknown> = {};
  let hasChanged = false;
  for (const field of fields) {
    const oldValue = readField(table, oldRow, field);
    const newValue = readField(table, newRow, field);
    if (isSameValue(oldValue, newValue)) continue;
    before[field] = oldValue;
    after[field] = newValue;
    hasChanged = true;
  }
  return hasChanged ? { id, before, after } : null;
}
