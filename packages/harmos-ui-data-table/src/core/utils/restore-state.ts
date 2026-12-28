import loadFormulaRuntime, {
  getFormulaRuntime,
} from "../../features/formulas/utils/load-formula-runtime";
import { scrollTo } from "../../features/row-layout/utils/scroll-table";
import { ROOT_ROW_ID } from "../../features/rows/types";
import { type DataTableInitialState } from "../../types/state";
import { type Table } from "../table";
import dropDamagedState from "./drop-damaged-state";
import { runPageRestore } from "./page-restore";

type SavedPart<Key extends keyof DataTableInitialState> = NonNullable<
  DataTableInitialState[Key]
>;

function restoreWidths(table: Table, widths: Readonly<Record<string, number>>) {
  const { getState, setState } = table.store;
  for (const field in widths) {
    table.api.setColumnWidth(field, widths[field] ?? 0);
  }
  // No method forgets a width, so a column goes back to its own width here.
  const kept = new Map<string, number>();
  for (const [field, width] of getState().columnWidths) {
    if (Object.hasOwn(widths, field)) kept.set(field, width);
  }
  if (kept.size < getState().columnWidths.size)
    setState({ columnWidths: kept });
}

function restoreColumns(table: Table, saved: SavedPart<"columns">) {
  const { columnVisibilityModel, orderedFields, widths } = saved;
  if (columnVisibilityModel != null) {
    table.api.setColumnVisibilityModel(columnVisibilityModel);
  }
  // `setColumnIndex` moves one column. Only the state takes a whole order, as `initialState` does.
  if (orderedFields != null) {
    table.store.setState({ columnOrder: orderedFields });
  }
  if (widths != null) restoreWidths(table, widths);
}

/**
 * Whether a data source has loaded the number of rows that belongs to the state. The saved number is
 * older, and without a new filter or new groups, no answer would correct it.
 */
function hasLoadedCount(table: Table, state: DataTableInitialState): boolean {
  const { api, store } = table;
  const { serverBranches, loadingBranches } = store.getState();
  if (serverBranches?.has(ROOT_ROW_ID) !== true) return false;
  if (loadingBranches.has(ROOT_ROW_ID)) return false;
  const { filter, rowGrouping, pivoting } = state;
  const pairs = [
    [filter?.filterModel, api.getFilterModel()],
    [rowGrouping?.model, api.getRowGroupingModel()],
    [pivoting?.model, api.getPivotModel()],
    [pivoting?.active, api.isPivotActive()],
  ];
  return pairs.every(
    ([saved, current]) =>
      saved == null || JSON.stringify(saved) === JSON.stringify(current),
  );
}

function restorePagination(
  table: Table,
  saved: SavedPart<"pagination">,
  hasCount: boolean,
) {
  const { api } = table;
  const { rowCount, meta, paginationModel } = saved;
  if (!hasCount && rowCount != null) api.setRowCount(rowCount);
  if (!hasCount && meta != null) api.setPaginationMeta(meta);
  if (paginationModel != null) {
    api.setPaginationModel({ ...api.getPaginationModel(), ...paginationModel });
  }
}

/** Restores what decides which rows and columns exist. */
function restoreStructure(table: Table, state: DataTableInitialState) {
  const { api } = table;
  const { computedColumns, pivoting, rowGrouping, aggregation } = state;
  if (computedColumns?.model != null) {
    api.setComputedColumns(computedColumns.model);
  }
  if (pivoting?.model != null) api.setPivotModel(pivoting.model);
  if (pivoting?.active != null) api.setPivotActive(pivoting.active);
  if (rowGrouping?.model != null) api.setRowGroupingModel(rowGrouping.model);
  if (aggregation?.model != null) api.setAggregationModel(aggregation.model);
}

/** Restores what belongs to single rows, and the open panel. */
function restoreView(table: Table, state: DataTableInitialState) {
  const { api } = table;
  const { density, detailPanel, rowSelection, openPanel, scroll } = state;
  if (density != null) api.setDensity(density);
  if (detailPanel?.expandedRowIds != null) {
    api.setExpandedDetailPanels(new Set(detailPanel.expandedRowIds));
  }
  if (rowSelection?.model != null) {
    const { type, ids } = rowSelection.model;
    api.setRowSelectionModel({ type, ids: new Set(ids) });
  }
  if (openPanel === null) api.hidePanel();
  else if (openPanel !== undefined) api.showPanel(openPanel);
  // `api.scroll` can move the page, whose place a saved state does not know.
  if (scroll != null) scrollTo(table, scroll);
}

function restore(table: Table, state: DataTableInitialState) {
  const { api } = table;
  const { columns, pinnedColumns, sorting, filter, pagination } = state;
  // Before the filter and the groups of the state replace the current ones.
  const hasCount = hasLoadedCount(table, state);
  const restoreParts = () => {
    restoreStructure(table, state);
    if (columns != null) restoreColumns(table, columns);
    if (pinnedColumns != null) api.setPinnedColumns(pinnedColumns);
    if (sorting?.sortModel != null) api.setSortModel(sorting.sortModel);
    if (filter?.filterModel != null) api.setFilterModel(filter.filterModel);
    // The page comes after the filter, which can change the number of pages.
    if (pagination != null) restorePagination(table, pagination, hasCount);
    restoreView(table, state);
  };
  const hasPage = pagination?.paginationModel?.page != null;
  table.store.batch(() => {
    if (hasPage) runPageRestore(table, restoreParts);
    else restoreParts();
  });
}

/** The states of a table that wait for the code of the formulas, in the order of their calls. */
const waitingStates = new WeakMap<Table, Array<DataTableInitialState>>();

/** The tables that left the page. A table that React only hides for a wait is not one of them. */
const goneTables = new WeakSet<Table>();

/** The gone tables whose wait has ended. Their states are restored if the table comes back. */
const dueTables = new WeakSet<Table>();

function restoreWaitingStates(table: Table) {
  const states = waitingStates.get(table) ?? [];
  waitingStates.delete(table);
  dueTables.delete(table);
  for (const state of states) {
    try {
      restore(table, state);
    } catch (error) {
      // The call that gave the state has returned, so no caller gets the error. The states
      // behind it are still restored.
      console.error(error);
    }
  }
}

/**
 * Says whether the table left the page. A state that waited is not restored for a table that is
 * gone, so no callback of the app runs for it later. A table that comes back, for example from a
 * hidden `Activity`, then gets the states whose wait ended in between.
 */
export function setTableGone(table: Table, isGone: boolean): void {
  if (isGone) {
    goneTables.add(table);
    return;
  }
  goneTables.delete(table);
  if (dueTables.has(table)) restoreWaitingStates(table);
}

async function restoreWithFormulas(table: Table) {
  try {
    await loadFormulaRuntime();
  } catch (error) {
    // The states are restored anyway. Their computed columns then have no values.
    console.error(error);
  }
  // The states of a gone table stay, and `setTableGone` restores them if the table comes back.
  if (goneTables.has(table)) dueTables.add(table);
  else restoreWaitingStates(table);
}

/**
 * Restores a saved state through the public methods, so a controlled model asks the app. The keys
 * that `saved` lacks, and the ones whose shape does not fit, stay as they are.
 *
 * A state with computed columns waits for the code of the formulas, if the page has not loaded it
 * and the table has no data source. Without the values of the columns, the filter, the page and
 * the selection of the state would count other rows.
 */
export default function restoreState(
  table: Table,
  saved: DataTableInitialState,
): void {
  const state = dropDamagedState(saved);
  const waiting = waitingStates.get(table) ?? null;
  if (waiting != null) {
    // A later state must not come before one that waits, or the older one would win.
    waiting.push(state);
    return;
  }
  // A table with a data source computes no formula, so its state has nothing to wait for.
  const hasFormulas =
    (state.computedColumns?.model?.length ?? 0) > 0 &&
    table.store.getProps().dataSource == null;
  if (!hasFormulas || getFormulaRuntime() != null) {
    restore(table, state);
    return;
  }
  waitingStates.set(table, [state]);
  void restoreWithFormulas(table);
}
