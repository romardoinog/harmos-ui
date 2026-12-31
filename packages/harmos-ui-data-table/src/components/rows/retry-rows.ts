import { type Table } from "../../core/table";
import getRenderedRanges from "../../features/data-source/utils/get-rendered-ranges";
import getRequestParams, {
  getRequestSize,
  isLazy,
  type RowRange,
} from "../../features/data-source/utils/get-request-params";
import { ROOT_ROW_ID, type RowId } from "../../features/rows/types";

/** Returns the rows after the loaded ones of the top level. Null if it has no rows at all. */
function getNextRange(table: Table): RowRange | null {
  const branch = table.store.getState().serverBranches?.get(ROOT_ROW_ID);
  const count = branch?.rowIds.length ?? 0;
  if (count === 0) return null;
  return { start: count, end: count + getRequestSize(table) - 1 };
}

/**
 * Returns the page of a group with its first missing row, or its first page if no row is missing.
 * Null if the group has no loaded row.
 */
function getFirstMissingPage(table: Table, groupId: RowId): RowRange | null {
  const { serverBranches, rowsById } = table.store.getState();
  const rowIds = serverBranches?.get(groupId)?.rowIds ?? [];
  const isMissing = (id: RowId | null) => id == null || !rowsById.has(id);
  if (rowIds.every(isMissing)) return null;
  const size = getRequestSize(table);
  const place = Math.max(0, rowIds.findIndex(isMissing));
  const start = Math.floor(place / size) * size;
  // The number of rows of a group is known, so the last page can be shorter.
  return { start, end: Math.min(start + size, rowIds.length) - 1 };
}

/** Returns the rows that a list without pages still misses. Null if it has to load from its start. */
function getMissingRange(table: Table, parentId: RowId): RowRange | null {
  if (!isLazy(table)) return null;
  let fallback: RowRange | null;
  // Without a known number of rows, no skeleton stands behind the loaded ones of the top level.
  if (parentId === ROOT_ROW_ID) fallback = getNextRange(table);
  else fallback = getFirstMissingPage(table, parentId);
  if (fallback == null) return null;
  const ranges = getRenderedRanges(table, { onlySkeletons: true });
  return ranges.get(parentId) ?? fallback;
}

/**
 * Asks the data source again for the rows of a parent that did not load. A list without pages
 * keeps the rows that it has, so a person stays at the same place.
 */
export default function retryRows(table: Table, parentId: RowId): void {
  const range = getMissingRange(table, parentId);
  const params =
    range == null ? null : getRequestParams(table, parentId, range);
  // Without `keepRows`, a missing range that starts at place 0 would replace the whole list.
  const keepRows = range != null;
  // The cache can hold older rows than the request that failed asked for.
  const options = { ...params, keepRows, skipCache: true };
  void table.api.dataSource.fetchRows(parentId, options);
}
