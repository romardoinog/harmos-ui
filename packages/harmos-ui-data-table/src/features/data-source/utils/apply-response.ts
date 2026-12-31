import { type Table } from "../../../core/table";
import { ROOT_ROW_ID, type RowId } from "../../rows/types";
import {
  type GetRowsParams,
  type GetRowsResponse,
  type ServerBranch,
} from "../types";
import getFilledBranch from "./get-filled-branch";
import { isLazy } from "./get-request-params";

/** One question to the server, and what to do with the answer. */
export interface BranchRequest {
  parentId: RowId;
  params: GetRowsParams;
  /** Adds the rows to the loaded ones. Without it, they replace the list of the parent. */
  isFill: boolean;
}

/** Whether two answers hold the same row. The old object then stays, and its cells do not render. */
function isSameRow(a: object, b: object) {
  const keys = Reflect.ownKeys(b);
  if (keys.length !== Reflect.ownKeys(a).length) return false;
  for (const key of keys) {
    if (!Object.is(Reflect.get(a, key), Reflect.get(b, key))) return false;
  }
  return true;
}

/** Returns the key of a row of one level. Null below the last group, where a row has none. */
function readGroupKey(table: Table, depth: number, row: object): string | null {
  const { dataSource, treeData } = table.store.getProps();
  const isPivotActive = table.api.isPivotActive();
  const field = table.api.getRowGroupingModel()[depth] ?? null;
  if (field == null && (treeData !== true || isPivotActive)) return null;
  const key = dataSource?.getGroupKey?.(row) ?? null;
  if (key != null || field == null || !isPivotActive) return key;
  // Each row of a pivot is the result of a group, so its title is the value of its field.
  return String(Reflect.get(row, field) ?? "");
}

function getRowCount(
  table: Table,
  parentId: RowId,
  response: GetRowsResponse,
): number {
  const { rowCount, dataSource } = table.store.getProps();
  const { rowsById, rowCount: storedCount } = table.store.getState();
  if (parentId === ROOT_ROW_ID) {
    return rowCount ?? response.rowCount ?? storedCount ?? -1;
  }
  const row = rowsById.get(parentId);
  const childrenCount =
    row == null ? undefined : dataSource?.getChildrenCount?.(row);
  const count = response.rowCount ?? childrenCount ?? -1;
  // A group cannot load without a known end, so its first answer counts as the whole list.
  return count < 0 ? response.rows.length : count;
}

function getNextBranch(
  table: Table,
  { parentId, params, isFill }: BranchRequest,
  response: GetRowsResponse,
  rowIds: ReadonlyArray<RowId>,
): ServerBranch {
  if (!isLazy(table)) {
    return { rowIds, rowCount: response.rowCount ?? rowIds.length };
  }
  const { serverBranches } = table.store.getState();
  const previous = isFill ? serverBranches?.get(parentId)?.rowIds : null;
  return getFilledBranch(previous ?? [], {
    start: params.start,
    end: params.end,
    rowIds,
    rowCount: getRowCount(table, parentId, response),
    isLast: response.pageInfo?.hasNextPage === false,
  });
}

/** Lists the rows that the branches still show, each parent in front of its children. */
function listShownRows(
  branches: ReadonlyMap<RowId, ServerBranch>,
  rows: ReadonlyMap<RowId, object>,
): ReadonlyMap<RowId, object> {
  // While the top level loads, nobody knows which rows are left.
  if (!branches.has(ROOT_ROW_ID)) return rows;
  const shownRows = new Map<RowId, object>();
  function addBranch(parentId: RowId) {
    for (const id of branches.get(parentId)?.rowIds ?? []) {
      const row = id == null ? undefined : rows.get(id);
      if (id == null || row == null || shownRows.has(id)) continue;
      shownRows.set(id, row);
      addBranch(id);
    }
  }
  addBranch(ROOT_ROW_ID);
  return shownRows;
}

/** Returns the entries of the rows that are still there, and of the root. */
function keepKnown<Value>(
  entries: ReadonlyMap<RowId, Value>,
  rows: ReadonlyMap<RowId, object>,
): Map<RowId, Value> {
  const known = new Map<RowId, Value>();
  for (const [id, value] of entries) {
    if (id === ROOT_ROW_ID || rows.has(id)) known.set(id, value);
  }
  return known;
}

function storePageInfo(
  table: Table,
  { rowCount, pageInfo }: GetRowsResponse,
  isListOpen: boolean,
) {
  const hasNextPage = pageInfo?.hasNextPage;
  if (rowCount !== undefined) table.api.setRowCount(rowCount);
  else if (hasNextPage !== undefined) table.api.setRowCount(-1);
  if (isLazy(table)) {
    // The end of a list without pages is the only sign of its number of rows.
    table.api.setPaginationMeta({ hasNextPage: isListOpen });
  } else if (hasNextPage !== undefined) {
    table.api.setPaginationMeta({ hasNextPage });
  }
}

/** Puts the answer of a server into the table. Rows with a known id keep their children. */
export default function applyResponse(
  table: Table,
  request: BranchRequest,
  response: GetRowsResponse,
): void {
  const { api, store } = table;
  const { parentId, params, isFill } = request;
  const state = store.getState();
  const rows = new Map(state.rowsById);
  const groupKeys = new Map(state.serverGroupKeys);
  // A server can send one row twice, for example after a join. A row has only one place.
  const ids = new Set<RowId>();
  for (const row of response.rows) {
    const id = api.getRowId(row);
    const previous = rows.get(id);
    const isKept = previous != null && isSameRow(previous, row);
    if (!isKept) rows.set(id, row);
    const groupKey = readGroupKey(table, params.groupKeys.length, row);
    if (groupKey != null) groupKeys.set(id, groupKey);
    ids.add(id);
  }

  const branches = new Map(state.serverBranches);
  const branch = getNextBranch(table, request, response, [...ids]);
  branches.set(parentId, branch);
  const shownRows = listShownRows(branches, rows);
  const loadingBranches = new Set(state.loadingBranches);
  loadingBranches.delete(parentId);
  const branchErrors = keepKnown(state.branchErrors, shownRows);
  branchErrors.delete(parentId);

  store.batch(() => {
    store.setState({
      serverBranches: keepKnown(branches, shownRows),
      serverGroupKeys: keepKnown(groupKeys, shownRows),
      loadingBranches,
      branchErrors,
    });
    if (parentId === ROOT_ROW_ID) {
      const { aggregateRow, pivotColumns } = response;
      const kept = isFill ? state : null;
      store.setState({
        serverAggregateRow: aggregateRow ?? kept?.serverAggregateRow ?? null,
        serverPivotColumns: pivotColumns ?? kept?.serverPivotColumns ?? null,
      });
    }
    const nextRows = [...shownRows.values()];
    // The updates that wait for `throttleRowsMs` can belong to a row that this answer leaves alone.
    const isWholeTable = parentId === ROOT_ROW_ID && !isFill;
    if (isWholeTable) api.setRows(nextRows);
    else table.events.publish("rowsArrange", { rows: nextRows });
    if (parentId === ROOT_ROW_ID) {
      storePageInfo(table, response, branch.rowCount < 0);
    }
  });
}
