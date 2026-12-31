import { type FeaturePart } from "../../core/feature";
import { type InitialStateInput, type Table } from "../../core/table";
import { type DataTableProps } from "../../types/props";
import { getRowUpdate } from "../editing/utils/saved-row";
import { getKnownCount } from "../pagination/utils/create-pages";
import { ROOT_ROW_ID, type RowId } from "../rows/types";
import { type DataSourceApi, type DataSourceState } from "./types";
import { dropRows } from "./utils/branch-state";
import createQueryWatcher from "./utils/create-query-watcher";
import createRowFetcher, { type RowFetcher } from "./utils/create-row-fetcher";

function createEmptyState(hasDataSource: boolean): DataSourceState {
  return {
    serverBranches: hasDataSource ? new Map() : null,
    serverGroupKeys: new Map(),
    // The first request starts after the first paint, which must not say "No rows".
    loadingBranches: new Set<RowId>(hasDataSource ? [ROOT_ROW_ID] : []),
    branchErrors: new Map(),
    serverAggregateRow: null,
    serverPivotColumns: null,
  };
}

/** Returns the state of a table that has loaded nothing from a server. */
export function getDataSourceInitialState(
  input: InitialStateInput,
): DataSourceState {
  return createEmptyState(input.props.dataSource != null);
}

/** Creates `editRow`, which saves on the server and then shows what the server returned. */
function createEditRow(
  table: Table,
  expireAnswers: () => void,
): DataSourceApi["dataSource"]["editRow"] {
  return async (params) => {
    const { dataSource, onDataSourceError } = table.store.getProps();
    if (dataSource?.updateRow == null) return null;
    try {
      const saved = await dataSource.updateRow(params);
      // A new data source can have another row with the same id, and its answers are not old.
      if (!Object.is(table.store.getProps().dataSource, dataSource)) {
        return saved;
      }
      expireAnswers();
      // `updateRows` would add a row that left the table during the save, for example with its page.
      const row = table.selectors.latestRow(params.rowId);
      if (row != null) {
        const { previousRow: oldRow, updatedRow: sentRow } = params;
        const save = { oldRow, sentRow, result: saved };
        table.api.updateRows([getRowUpdate(row, save)]);
      }
      return saved;
    } catch (cause) {
      const { rowId } = params;
      // Without a handler, the open editor would be the only sign that the save failed.
      if (onDataSourceError == null) console.error(cause);
      else onDataSourceError({ type: "updateRow", rowId, cause });
      // The editor must stay open, so it needs the failure too.
      throw cause;
    }
  };
}

/** Creates the timer behind `dataSourceRevalidateMs`. */
function createRevalidation(table: Table, revalidate: () => void) {
  let timer: ReturnType<typeof setInterval> | null = null;
  function stop() {
    if (timer != null) clearInterval(timer);
    timer = null;
  }
  return {
    stop,
    restart() {
      stop();
      const { dataSource, dataSourceRevalidateMs = 0 } = table.store.getProps();
      if (dataSource == null || dataSourceRevalidateMs <= 0) return;
      timer = setInterval(revalidate, dataSourceRevalidateMs);
    },
  };
}

/**
 * Loads rows when a group opens and when a person scrolls, and forgets old answers after an edit.
 * Returns what stops each listener.
 */
function listenToRows(table: Table, fetcher: RowFetcher) {
  const { openGroup, lazyLoading, expireAnswers } = fetcher;
  const { subscribe } = table.events;
  return [
    ...listenToDeletes(table, fetcher),
    subscribe("rowUpdateSaved", () => {
      const { dataSource } = table.store.getProps();
      // With `updateRow`, `editRow` did it before it stored the row.
      if (dataSource != null && dataSource.updateRow == null) expireAnswers();
    }),
    subscribe("rowExpansionChange", ({ node, isExpanded }) => {
      if (isExpanded) void openGroup(node.id);
    }),
    subscribe("rowsScrollEnd", lazyLoading.reachEnd),
    subscribe("renderRangeChange", lazyLoading.loadSkeletons),
  ];
}

/** Takes the rows that `updateRows` deletes out of the lists of the server. */
function listenToDeletes(
  table: Table,
  { lazyLoading, expireAnswers }: RowFetcher,
) {
  /** With `throttleRowsMs`, the rows leave the table later than the order to delete them. */
  const waitingIds = new Set<RowId>();
  return [
    table.events.subscribe("rowsDelete", ({ ids }) => {
      if (table.store.getProps().dataSource == null) return;
      // The old answers still hold the rows.
      expireAnswers();
      for (const id of ids) waitingIds.add(id);
    }),
    table.events.subscribe("rowsSet", () => {
      const { rowsById } = table.store.getState();
      const goneIds = new Set<RowId>();
      for (const id of waitingIds) if (!rowsById.has(id)) goneIds.add(id);
      if (goneIds.size === 0) return;
      for (const id of goneIds) waitingIds.delete(id);
      const lostCount = dropRows(table, goneIds);
      const count = getKnownCount(table);
      if (lostCount > 0 && count >= lostCount) {
        table.api.setRowCount(count - lostCount);
      }
      lazyLoading.reloadSkeletons();
    }),
  ];
}

/**
 * Opens the first page of a new source, and forgets the number of rows of the old one. New props can
 * also bring the page that the app wants to show.
 */
function restartPages({ api, store }: Table, previous: DataTableProps) {
  // The first source can arrive late, and the page of `initialState` belongs to it.
  if (previous.dataSource == null) return;
  store.setState({ rowCount: null, paginationMeta: {} });
  const { paginationModel } = store.getProps();
  if (previous.paginationModel?.page === paginationModel?.page) api.setPage(0);
}

/** Creates the connection to a server, which loads rows when the shown query changes. */
export default function createDataSource(
  table: Table,
): FeaturePart<DataSourceApi> {
  const { getProps, setState, subscribe } = table.store;
  const fetcher = createRowFetcher(table);
  const { lazyLoading } = fetcher;
  const revalidation = createRevalidation(table, fetcher.revalidate);
  const checkQuery = createQueryWatcher(table, fetcher.reload);
  let isRunning = false;
  let isCheckQueued = false;

  /** Waits for the end of the current task, because a filter and its page can change one by one. */
  function queueCheck() {
    if (isCheckQueued) return;
    isCheckQueued = true;
    queueMicrotask(() => {
      isCheckQueued = false;
      if (!isRunning) return;
      checkQuery();
      lazyLoading.syncRowCount();
    });
  }

  return {
    api: {
      dataSource: {
        fetchRows: fetcher.fetchRows,
        editRow: createEditRow(table, fetcher.expireAnswers),
        clearCache: fetcher.clearCache,
      },
    },
    selectors: {},
    onPropsChange(previous) {
      const { dataSource, dataSourceRevalidateMs, rows } = getProps();
      if (!Object.is(previous.dataSource, dataSource)) {
        // A late answer of the old source must not fill the table.
        fetcher.cancelAll();
        fetcher.clearCache();
        setState(createEmptyState(dataSource != null));
        table.api.setRows(rows ?? []);
        restartPages(table, previous);
      }
      const isSameTimer =
        previous.dataSourceRevalidateMs === dataSourceRevalidateMs &&
        (previous.dataSource == null) === (dataSource == null);
      if (isRunning && !isSameTimer) revalidation.restart();
    },
    start() {
      isRunning = true;
      checkQuery();
      fetcher.resume();
      revalidation.restart();
      const stops = [subscribe(queueCheck), ...listenToRows(table, fetcher)];
      return () => {
        isRunning = false;
        revalidation.stop();
        fetcher.stop();
        for (const stop of stops) stop();
      };
    },
  };
}
