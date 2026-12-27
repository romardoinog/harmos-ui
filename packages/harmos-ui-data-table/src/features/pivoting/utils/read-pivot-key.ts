import { type Table } from "../../../core/table";
import getCellText from "../../../core/utils/get-cell-text";
import { type ColumnState } from "../../../types/column";
import { type RowId } from "../../rows/types";
import readPivotValue from "./read-pivot-value";

/** The value of a cell that names a row or a column of the pivot. */
export interface PivotKey {
  /** Sorts the groups. Null if the cell is empty. */
  value: unknown;
  /** The shown text. Two cells with the same text belong together. */
  title: string;
}

/** Reads the key of a row for one field of the pivot. */
export default function readPivotKey(
  table: Table,
  id: RowId,
  row: object,
  column: ColumnState,
): PivotKey {
  let value: unknown;
  if (column.groupingValueGetter != null) {
    value = column.groupingValueGetter(
      Reflect.get(row, column.field),
      row,
      column,
    );
    if (value != null && !(value instanceof Date)) {
      return { value, title: String(value) };
    }
  } else {
    value = readPivotValue(column, row, table.api);
  }
  if (value == null) return { value: null, title: "" };
  const content = { row, value, aggregation: null };
  return { value, title: getCellText(table, id, column, content) };
}
