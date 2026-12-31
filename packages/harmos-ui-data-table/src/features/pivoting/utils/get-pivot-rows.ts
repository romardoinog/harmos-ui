import { type Table } from "../../../core/table";
import { type ColumnState } from "../../../types/column";
import { type RowId } from "../../rows/types";
import { type PivotColumns, type PivotValue } from "./get-pivot-columns";
import { type PivotField } from "./get-pivot-fields";
import { getPivotCellKey } from "./pivot-groups";
import readPivotKey from "./read-pivot-key";
import readPivotValue from "./read-pivot-value";

/** What a pivot needs to turn a row of the app into cells. */
export interface PivotRowsInput {
  rows: ReadonlyMap<RowId, object>;
  rowFields: ReadonlyArray<PivotField>;
  values: ReadonlyArray<PivotValue>;
  /** The column groups of each row, the outer one first. */
  paths: ReadonlyMap<RowId, ReadonlyArray<string>>;
  fields: PivotColumns["fields"];
}

/** One row field of the pivot, with what its groups sort by. */
export interface PivotRowLevel {
  column: ColumnState;
  /** The value of the first cell behind each group key. */
  values: Map<unknown, unknown>;
}

/** The rows of a pivot, and its row fields by name. */
export interface PivotRows {
  rows: ReadonlyMap<RowId, object>;
  rowLevels: ReadonlyMap<string, PivotRowLevel>;
}

/**
 * Returns a row with its group keys and its values under the pivot columns. The tree groups these
 * rows and the aggregation joins their values, so each group becomes one line of the pivot.
 */
export default function getPivotRows(
  table: Table,
  { rows, rowFields, values, paths, fields }: PivotRowsInput,
): PivotRows {
  const pivotRows = new Map<RowId, object>();
  const rowLevels = new Map<string, PivotRowLevel>();
  if (rowFields.length === 0) return { rows: pivotRows, rowLevels };
  for (const { column } of rowFields) {
    rowLevels.set(column.field, { column, values: new Map() });
  }
  for (const [id, row] of rows) {
    const cells: Record<string, unknown> = {};
    for (const [field, level] of rowLevels) {
      const { value, title } = readPivotKey(table, id, row, level.column);
      // The pivot has no such column to format a date or an option, so the title becomes the key.
      // A row without a key would stay outside of the groups.
      const key = (String(value ?? "") === title ? value : title) ?? "";
      cells[field] = key;
      if (!level.values.has(key)) level.values.set(key, value);
    }
    const path = paths.get(id) ?? [];
    for (const { source, definition } of values) {
      const { column } = source;
      const field = fields.get(getPivotCellKey(path, column.field));
      if (field === undefined) continue;
      const value =
        definition?.getCellValue == null
          ? (readPivotValue(column, row, table.api) ?? null)
          : definition.getCellValue({ row, field: column.field });
      if (value !== undefined) cells[field] = value;
    }
    pivotRows.set(id, cells);
  }
  return { rows: pivotRows, rowLevels };
}
