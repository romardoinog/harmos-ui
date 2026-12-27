import { type FeaturePart } from "../../core/feature";
import { type InitialStateInput, type Table } from "../../core/table";
import { ROOT_ROW_ID, type RowId } from "../rows/types";
import { type DataSourceApi, type DataSourceState } from "./types";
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
      if (table.selectors.latestRow(params.rowId) != null) {
        table.api.updateRows([saved]);
      }
      return saved;
    } catch (cause) {
      onDataSourceError?.({ type: "updateRow", rowId: params.rowId, cause });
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
function listenToRows(
  table: Table,
  { openGroup, lazyLoading, expireAnswers }: RowFetcher,
) {
  const { subscribe } = table.events;
  return [
    subscribe("rowUpdateSaved", () => {
      const { dataSource } = table.store.getProps();
      // With `updateRow`, `editRow` did it before it stored the row.
      if (dataSource != null && dataSource.updateRow == null) expireAnswers();
    }),
    subscribe("rowExpansionChange", ({ node, isExpanded }) => {
      if (isExpanded) void openGroup(node.id);
    }),
    subscribe("rowsScrollEnd", lazyLoading.loadNext),
    subscribe("renderRangeChange", lazyLoading.loadSkeletons),
  ];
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
      }
      const isSameTimer =
        previous.dataSourceRevalidateMs === dataSourceRevalidateMs &&
        (previous.dataSource == null) === (dataSource == null);
      if (isRunning && !isSameTimer) revalidation.restart();
    },
    start() {
      isRunning = true;
      checkQuery();
      revalidation.restart();
      const stops = [subscribe(queueCheck), ...listenToRows(table, fetcher)];
      return () => {
        isRunning = false;
        revalidation.stop();
        lazyLoading.stop();
        for (const stop of stops) stop();
      };
    },
  };
}
