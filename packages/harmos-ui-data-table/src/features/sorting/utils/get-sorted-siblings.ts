import { type Table } from "../../../core/table";
import { type ColumnState } from "../../../types/column";
import { type RowId } from "../../rows/types";
import {
  type SortComparator,
  type SortDirection,
  type SortItem,
  type SortModel,
} from "../types";
import getDefaultComparator from "./get-default-comparator";
import getSortSource from "./get-sort-source";

/** The values of one sort item for a list of siblings, by the index of the row. */
interface SortKeys {
  compare: SortComparator;
  values: ReadonlyArray<unknown>;
  cells: ReadonlyArray<{ id: RowId; field: string }>;
  /** The rows whose formula failed. They come last in both directions. */
  failed: ReadonlySet<number>;
}

function isFormulaError(value: unknown) {
  if (typeof value !== "object" || value == null) return false;
  return "kind" in value && value.kind === "error";
}

function getComparator(
  column: ColumnState,
  direction: SortDirection,
): SortComparator {
  const directed = column.getSortComparator?.(direction) ?? null;
  if (directed != null) return directed;
  const compare = column.sortComparator ?? getDefaultComparator(column.type);
  if (direction === "asc") return compare;
  return (a, b, aCell, bCell) => -compare(a, b, aCell, bCell);
}

function readSortKeys(
  table: Table,
  ids: ReadonlyArray<RowId>,
  item: SortItem,
): SortKeys | null {
  const source = getSortSource(table, item.field, ids);
  if (source == null) return null;
  const values: Array<unknown> = [];
  const cells: Array<{ id: RowId; field: string }> = [];
  const failed = new Set<number>();
  for (const id of ids) {
    const value = source.readValue(id);
    if (isFormulaError(value)) failed.add(values.length);
    values.push(value);
    cells.push({ id, field: item.field });
  }
  const compare = getComparator(source.column, item.sort);
  return { compare, values, cells, failed };
}

function compareRows(keys: SortKeys, a: number, b: number): number {
  const { compare, values, cells, failed } = keys;
  if (failed.size > 0 && (failed.has(a) || failed.has(b))) {
    return Number(failed.has(a)) - Number(failed.has(b));
  }
  const aCell = cells[a];
  const bCell = cells[b];
  if (aCell == null || bCell == null) return 0;
  return compare(values[a], values[b], aCell, bCell);
}

/** Sorts the rows of one parent. Rows that compare as equal keep the order of the app. */
export default function getSortedSiblings(
  table: Table,
  ids: ReadonlyArray<RowId>,
  sortModel: SortModel,
): ReadonlyArray<RowId> {
  const allKeys: Array<SortKeys> = [];
  for (const item of sortModel) {
    const keys = readSortKeys(table, ids, item);
    if (keys != null) allKeys.push(keys);
  }
  if (allKeys.length === 0) return ids;
  // Sorts indexes and not ids, so that a comparison needs no lookup by id.
  const indexes = Array.from(ids.keys());
  indexes.sort((a, b) => {
    for (const keys of allKeys) {
      const result = compareRows(keys, a, b);
      if (result !== 0) return result;
    }
    return a - b;
  });
  const sorted: Array<RowId> = [];
  for (const index of indexes) {
    const id = ids[index];
    if (id !== undefined) sorted.push(id);
  }
  return sorted;
}
