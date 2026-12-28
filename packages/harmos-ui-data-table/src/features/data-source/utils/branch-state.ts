import { type Table } from "../../../core/table";
import { ROOT_ROW_ID, type RowId } from "../../rows/types";
import { type DataSourceState, type ServerBranch } from "../types";

/** The rows and the open groups stay in the state, to match them with the answer by id. */
function dropTopLevel(serverBranches: DataSourceState["serverBranches"]) {
  const nextBranches = new Map(serverBranches);
  nextBranches.delete(ROOT_ROW_ID);
  return nextBranches;
}

/** Marks the rows of a parent as loading. With `isClearing`, the old rows of the table go away. */
export function startLoading(
  table: Table,
  parentId: RowId,
  isClearing: boolean,
): void {
  const { getState, setState } = table.store;
  const { serverBranches, loadingBranches, branchErrors } = getState();
  const nextErrors = new Map(branchErrors);
  nextErrors.delete(parentId);
  setState({
    loadingBranches: new Set([...loadingBranches, parentId]),
    branchErrors: nextErrors,
    // Without a change, the same map stays, because a new one builds the whole tree again.
    serverBranches: isClearing ? dropTopLevel(serverBranches) : serverBranches,
  });
}

/** Stores why the rows of a parent did not load. Without `keepRows`, its old rows go away. */
export function failLoading(
  table: Table,
  parentId: RowId,
  cause: unknown,
  keepRows: boolean,
): void {
  const { getState, setState, batch } = table.store;
  const { serverBranches, loadingBranches, branchErrors } = getState();
  const nextLoading = new Set(loadingBranches);
  nextLoading.delete(parentId);
  batch(() => {
    setState({
      loadingBranches: nextLoading,
      branchErrors: new Map(branchErrors).set(parentId, cause),
    });
    if (keepRows) return;
    if (parentId !== ROOT_ROW_ID) {
      const nextBranches = new Map(serverBranches);
      nextBranches.delete(parentId);
      setState({ serverBranches: nextBranches });
      return;
    }
    setState({
      serverBranches: new Map([[ROOT_ROW_ID, { rowIds: [], rowCount: 0 }]]),
      serverAggregateRow: null,
      serverPivotColumns: null,
    });
    table.api.setRows([]);
  });
}

/** Forgets the rows under a parent, but not the ones directly in its list. */
export function dropChildBranches(table: Table, parentId: RowId): void {
  const { getState, setState } = table.store;
  const { serverBranches } = getState();
  if (serverBranches == null) return;
  const nextBranches = new Map(serverBranches);

  function dropUnder(branch: ServerBranch | undefined) {
    for (const id of branch?.rowIds ?? []) {
      const child = id == null ? undefined : nextBranches.get(id);
      if (id == null || child == null) continue;
      nextBranches.delete(id);
      dropUnder(child);
    }
  }

  dropUnder(nextBranches.get(parentId));
  if (nextBranches.size !== serverBranches.size) {
    setState({ serverBranches: nextBranches });
  }
}

/**
 * Takes deleted rows out of the lists of the server, where a skeleton would stand in their place.
 * Returns how many rows the top level lost.
 */
export function dropRows(table: Table, ids: ReadonlySet<RowId>): number {
  const { getState, setState } = table.store;
  const { serverBranches } = getState();
  // While the top level loads, its answer decides which rows are left.
  if (serverBranches?.has(ROOT_ROW_ID) !== true) return 0;
  const nextBranches = new Map<RowId, ServerBranch>();

  /** Copies a list and the ones under it. The lists under a deleted row go away with it. */
  function copyBranch(parentId: RowId) {
    const branch = serverBranches?.get(parentId) ?? null;
    if (branch == null) return 0;
    const rowIds = branch.rowIds.filter((id) => id == null || !ids.has(id));
    const lostCount = branch.rowIds.length - rowIds.length;
    const { rowCount } = branch;
    nextBranches.set(parentId, {
      rowIds,
      rowCount: rowCount < 0 ? rowCount : Math.max(0, rowCount - lostCount),
    });
    for (const id of rowIds) if (id != null) copyBranch(id);
    return lostCount;
  }

  const lostCount = copyBranch(ROOT_ROW_ID);
  setState({ serverBranches: nextBranches });
  return lostCount;
}
