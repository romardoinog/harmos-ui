import createModel from "../../../core/create-model";
import createSelector from "../../../core/create-selector";
import { type Table } from "../../../core/table";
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
  /** Opens the last page if the model names a page behind it. */
  leaveMissingPage: () => void;
  /** Takes the page size that fits, for `autoPageSize`. */
  setFittingSize: (pageSize: number) => void;
}

/** Whether `rows` holds only the current page. */
export function isPagedByServer(table: Table): boolean {
  const { paginationMode, dataSource } = table.store.getProps();
  return paginationMode === "server" || dataSource != null;
}

/** Whether the table shows its rows in pages. A list that loads while it scrolls has none. */
export function hasPages(table: Table): boolean {
  const { pagination, lazyLoading, dataSource } = table.store.getProps();
  return pagination !== false && !(lazyLoading === true && dataSource != null);
}

/** Returns the number of rows over all pages, or -1 if the server did not give it. */
function getKnownCount(table: Table) {
  if (!isPagedByServer(table)) return selectPagedRows(table).count;
  const { getState, getProps } = table.store;
  return getProps().rowCount ?? getState().rowCount ?? -1;
}

function toShownPage(table: Table, { page, pageSize }: PaginationModel) {
  const requestedPage = Math.max(0, page);
  if (!hasPages(table)) return requestedPage;
  if (pageSize <= 0) return isPagedByServer(table) ? requestedPage : 0;
  const count = getKnownCount(table);
  // The rows can still load, and an app often passes 0 until then. So the page counts until there
  // is a row.
  if (count <= 0) return requestedPage;
  const lastPage = Math.ceil(count / pageSize) - 1;
  return Math.min(requestedPage, lastPage);
}

/** Returns the page that starts at or before the first row that shows now. */
function getPageOfFirstRow(shown: PaginationModel, pageSize: number) {
  if (pageSize <= 0 || shown.pageSize <= 0) return 0;
  return Math.floor((shown.page * shown.pageSize) / pageSize);
}

function isSameModel(a: PaginationModel, b: PaginationModel) {
  return a.page === b.page && a.pageSize === b.pageSize;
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

/** Connects the pagination model with the number of rows and with `autoPageSize`. */
export default function createPages(
  table: Table,
  order: Pick<OrderWatch, "hasOldFilter">,
): Pages {
  const { getState, getProps, setState, batch } = table.store;
  const model = createPageModel(table);
  // The last correction that the app got. An app that ignores it must not get it again and again.
  let lastCorrection: string | null = null;

  const selectShownModel = createSelector(
    (_table: Table) => {
      const given = model.get();
      const { fittingPageSize } = getState();
      const isFitting = getProps().autoPageSize === true;
      const pageSize = isFitting
        ? (fittingPageSize ?? given.pageSize)
        : given.pageSize;
      const page = toShownPage(table, { page: given.page, pageSize });
      return { page, pageSize };
    },
    (shown): PaginationModel => shown,
  );
  const get = () => selectShownModel(table);

  function set(next: PaginationModel) {
    // The rows still follow the old filter, so their number says nothing about the restored page.
    const isUnchecked = isRestoringPage(table) && order.hasOldFilter();
    const page = isUnchecked ? next.page : toShownPage(table, next);
    const valid = { ...next, page };
    if (!isSameModel(model.get(), valid)) model.set(valid);
  }

  return {
    get,
    set,
    setPageSize: (pageSize) =>
      set({ page: getPageOfFirstRow(get(), pageSize), pageSize }),
    leaveMissingPage() {
      if (order.hasOldFilter()) return;
      const given = model.get();
      const shown = get();
      if (isSameModel(given, shown)) {
        lastCorrection = null;
        return;
      }
      const correction = JSON.stringify([given, shown]);
      if (correction === lastCorrection) return;
      lastCorrection = correction;
      model.set(shown);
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
