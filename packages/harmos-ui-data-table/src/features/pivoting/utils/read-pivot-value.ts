import { type DataTableApi } from "../../../types/api";
import { type ColumnState } from "../../../types/column";

/** Reads a cell of a column that an active pivot took out of the table. */
export default function readPivotValue(
  column: ColumnState,
  row: object,
  api: DataTableApi,
): unknown {
  const value: unknown = Reflect.get(row, column.field);
  return column.valueGetter == null
    ? value
    : column.valueGetter(value, row, column, api);
}
