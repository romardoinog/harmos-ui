import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import { type EditCellProps } from "../types";

export type RowDrafts = Readonly<Record<string, EditCellProps>>;

/** Returns a copy of a record without one key. */
export function omitKey<Value>(
  record: Readonly<Record<string, Value>>,
  key: string,
): Readonly<Record<string, Value>> {
  const rest = { ...record };
  delete rest[key];
  return rest;
}

/** Returns the drafts of a row, or null if no cell of it is in edit mode. */
export function getRowDrafts(table: Table, id: RowId): RowDrafts | null {
  const { editRows } = table.store.getState();
  // Every object also has members such as `constructor`, which can be the id of a row or a field.
  return Object.hasOwn(editRows, id) ? (editRows[id] ?? null) : null;
}

/** Returns the draft of a cell, or null if the cell is not in edit mode. */
export function getDraft(
  table: Table,
  id: RowId,
  field: string,
): EditCellProps | null {
  const drafts = getRowDrafts(table, id);
  if (drafts == null || !Object.hasOwn(drafts, field)) return null;
  return drafts[field] ?? null;
}

/** Adds or replaces drafts of a row. */
export function setDrafts(table: Table, id: RowId, drafts: RowDrafts): void {
  const { editRows } = table.store.getState();
  table.store.setState({
    editRows: { ...editRows, [id]: { ...getRowDrafts(table, id), ...drafts } },
  });
}

/** Throws away the draft of a cell, or without a field all drafts of the row. */
export function removeDrafts(
  table: Table,
  id: RowId,
  field: string | null,
): void {
  const { editRows } = table.store.getState();
  const rest =
    field == null ? {} : omitKey(getRowDrafts(table, id) ?? {}, field);
  const isEmpty = Object.keys(rest).length === 0;
  table.store.setState({
    editRows: isEmpty
      ? omitKey(editRows, String(id))
      : { ...editRows, [id]: rest },
  });
}
