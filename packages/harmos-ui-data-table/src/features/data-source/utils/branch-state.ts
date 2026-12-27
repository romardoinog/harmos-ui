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
