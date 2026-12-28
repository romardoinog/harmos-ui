import createModel from "../../../core/create-model";
import createSelector from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import isTableLoading from "../../../core/utils/is-table-loading";
import { isRestoringPage } from "../../../core/utils/page-restore";
import { type PaginationModel } from "../types";
import { type OrderWatch } from "./create-order-watch";
import selectPagedRows from "./select-paged-rows";

/** Reads and changes the current page. */
export interface Pages {
  /** Returns the page that shows. It differs from the model if the model names a missing page. */
  get: () => PaginationModel;
  set: (model: PaginationModel) => void;
  setPageSize: (pageSize: number) => void;
  /** Remembers that the table had rows. Runs at the start and after each change of the table. */
  noteRows: () => void;
  /** Opens the last page if the model names a page behind it, or the first one if all rows left. */
  leaveMissingPage: () => void;
  /** Takes the page size that fits, for `autoPageSize`. */
  setFittingSize: (pageSize: number) => void;
}

/** Whether `rows` holds only the current page. */
export function isPagedByServer(table: Table): boolean {
  const { paginationMode, dataSource } = table.store.getProps();
  return paginationMode === "server" || dataSource != null;
}

/**
 * Whether the app passes the rows of each server page itself, without a `dataSource`. Such an app
 * can pass a count of 0 between two pages without `loading`, so its 0 is never taken as final.
 */
export function isPagedByApp(table: Table): boolean {
  const { paginationMode, dataSource } = table.store.getProps();
  return paginationMode === "server" && dataSource == null;
}

/** Whether the table shows its rows in pages. A list that loads while it scrolls has none. */
export function hasPages(table: Table): boolean {
  const { pagination, lazyLoading, dataSource } = table.store.getProps();
  return pagination !== false && !(lazyLoading === true && dataSource != null);
}

/** Returns the number of rows over all pages, or -1 if the server did not give it. */
export function getKnownCount(table: Table): number {
  if (!isPagedByServer(table)) return selectPagedRows(table).count;
  const { getState, getProps } = table.store;
  return getProps().rowCount ?? getState().rowCount ?? -1;
}

/** Returns the page that shows. `hasLostRows` tells a count of 0 that is final from an early one. */
function toShownPage(
  table: Table,
  { page, pageSize }: PaginationModel,
  hasLostRows: (page: number) => boolean,
) {
  // An app can read the page from an address, and `NaN` would show no rows.
  const requestedPage = Math.max(0, page) || 0;
  if (!hasPages(table)) return requestedPage;
  const count = getKnownCount(table);
  if (count === 0 && hasLostRows(page)) return 0;
  if (pageSize <= 0) return isPagedByServer(table) ? requestedPage : 0;
  // The rows can still load, and an app often passes 0 until then. So the page counts until there
  // is a row.
  if (count <= 0) return requestedPage;
  const lastPage = Math.ceil(count / pageSize) - 1;
  return Math.min(requestedPage, lastPage);
}

/** Returns the page that starts at or before the first row that shows now. */
export function getPageOfFirstRow(
  shown: PaginationModel,
  pageSize: number,
): number {
  if (pageSize <= 0 || shown.pageSize <= 0) return 0;
  return Math.floor((shown.page * shown.pageSize) / pageSize);
}

/** Whether two models name the same page with the same size. */
export function isSameModel(a: PaginationModel, b: PaginationModel): boolean {
  // `NaN` equals only itself here, so the app gets the correction of such a page once.
  return Object.is(a.page, b.page) && a.pageSize === b.pageSize;
}

function createPageModel(table: Table) {
  const { getState, getProps, setState } = table.store;
  return createModel(table, {
    readProp: () => getProps().paginationModel,
    readState: () => getState().paginationModel,
    writeState: (paginationModel) => setState({ paginationModel }),
    onChange: (next) => getProps().onPaginationModelChange?.(next),
    event: { name: "paginationModelChange", toParams: (next) => next },
  });
}

/**
 * Creates the memory of the pages. It is no state, because `onStateChange` would then run for it. A
 * selector may read it, because each change of it comes at a time when it changes no shown page.
 */
function createPageMemory(table: Table) {
  let hadRows = false;
  let lastCorrection: Record<"given" | "shown", PaginationModel> | null = null;
  return {
    noteRows() {
      if (!hadRows) hadRows = getKnownCount(table) > 0;
    },
    /** Whether the table had rows and lost all of them, so that only the first page is left. */
    hasLostRows(page: number) {
      if (!hadRows || isPagedByApp(table)) return false;
      if (!isTableLoading(table)) return true;
      // The app can pass its new page after a data source asked for the first one. If the old page
      // came back meanwhile, the data source would ask for the two pages in turn without an end.
      const { given, shown } = lastCorrection ?? {};
      return given?.page === page && shown?.page === 0;
    },
    /** Whether to tell the app. An app that ignores a correction must not get it again and again. */
    takeCorrection(given: PaginationModel, shown: PaginationModel) {
      const last = lastCorrection;
      lastCorrection = isSameModel(given, shown) ? null : { given, shown };
      if (lastCorrection == null) return false;
      if (last == null) return true;
      return !isSameModel(last.given, given) || !isSameModel(last.shown, shown);
    },
  };
}

/** Connects the pagination model with the number of rows and with `autoPageSize`. */
export default function createPages(
  table: Table,
  order: Pick<OrderWatch, "hasOldFilter">,
): Pages {
  const { getState, getProps, setState, batch } = table.store;
  const model = createPageModel(table);
  const { noteRows, hasLostRows, takeCorrection } = createPageMemory(table);

  const selectShownModel = createSelector(
    (_table: Table) => {
      const given = model.get();
      const { fittingPageSize } = getState();
      const isFitting = getProps().autoPageSize === true;
      const pageSize = isFitting
        ? (fittingPageSize ?? given.pageSize)
        : given.pageSize;
      const requested = { page: given.page, pageSize };
      return { page: toShownPage(table, requested, hasLostRows), pageSize };
    },
    (shown): PaginationModel => shown,
  );
  const get = () => selectShownModel(table);

  function set(next: PaginationModel) {
    // The rows still follow the old filter, so their number says nothing about the restored page.
    const isUnchecked = isRestoringPage(table) && order.hasOldFilter();
    let { page } = next;
    if (!isUnchecked) page = toShownPage(table, next, hasLostRows);
    const valid = { ...next, page };
    if (!isSameModel(model.get(), valid)) model.set(valid);
  }

  return {
    get,
    set,
    setPageSize: (pageSize) =>
      set({ page: getPageOfFirstRow(get(), pageSize), pageSize }),
    noteRows,
    leaveMissingPage() {
      if (order.hasOldFilter()) return;
      const shown = get();
      if (takeCorrection(model.get(), shown)) model.set(shown);
    },
    setFittingSize(pageSize) {
      if (pageSize === getState().fittingPageSize) return;
      batch(() => {
        const page = getPageOfFirstRow(get(), pageSize);
        setState({ fittingPageSize: pageSize });
        set({ page, pageSize });
      });
    },
  };
}
