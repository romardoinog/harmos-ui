import loadFormulaRuntime, {
  getFormulaRuntime,
} from "../../features/formulas/utils/load-formula-runtime";
import { scrollTo } from "../../features/row-layout/utils/scroll-table";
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

function restorePagination(table: Table, saved: SavedPart<"pagination">) {
  const { api } = table;
  const { rowCount, meta, paginationModel } = saved;
  if (rowCount != null) api.setRowCount(rowCount);
  if (meta != null) api.setPaginationMeta(meta);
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
  const restoreParts = () => {
    restoreStructure(table, state);
    if (columns != null) restoreColumns(table, columns);
    if (pinnedColumns != null) api.setPinnedColumns(pinnedColumns);
    if (sorting?.sortModel != null) api.setSortModel(sorting.sortModel);
    if (filter?.filterModel != null) api.setFilterModel(filter.filterModel);
    // The page comes after the filter, which can change the number of pages.
    if (pagination != null) restorePagination(table, pagination);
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

async function restoreWithFormulas(table: Table) {
  const wasInPage = table.elements.root != null;
  try {
    await loadFormulaRuntime();
  } catch (error) {
    // The states are restored anyway. Their computed columns then have no values.
    console.error(error);
  }
  const states = waitingStates.get(table) ?? [];
  waitingStates.delete(table);
  // The table left the page while it waited, so no callback of the app must run for it.
  if (wasInPage && table.elements.root == null) return;
  for (const state of states) restore(table, state);
}

/**
 * Restores a saved state through the public methods, so a controlled model asks the app. The keys
 * that `saved` lacks, and the ones whose shape does not fit, stay as they are.
 *
 * A state with computed columns waits for the code of the formulas, if the page has not loaded it.
 * Without their values, the filter, the page and the selection of the state would count other rows.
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
  const hasFormulas = (state.computedColumns?.model?.length ?? 0) > 0;
  if (!hasFormulas || getFormulaRuntime() != null) {
    restore(table, state);
    return;
  }
  waitingStates.set(table, [state]);
  void restoreWithFormulas(table);
}
