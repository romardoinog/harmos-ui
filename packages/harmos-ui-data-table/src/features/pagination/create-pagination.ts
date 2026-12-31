import createModel from "../../core/create-model";
import createSelector from "../../core/create-selector";
import { type FeaturePart } from "../../core/feature";
import { type InitialStateInput, type Table } from "../../core/table";
import isTableLoading from "../../core/utils/is-table-loading";
import { type DataTableProps } from "../../types/props";
import {
  type PaginationApi,
  type PaginationMeta,
  type PaginationState,
} from "./types";
import createConfirmedPage, {
  type ConfirmedPage,
} from "./utils/create-confirmed-page";
import createOrderWatch from "./utils/create-order-watch";
import createPageFit from "./utils/create-page-fit";
import createPages, {
  hasPages,
  isPagedByServer,
  type Pages,
} from "./utils/create-pages";
import selectPagedRows, { getPageRowIds } from "./utils/select-paged-rows";

const DEFAULT_PAGE_SIZE = 25;
const UNKNOWN_COUNT = -1;

/** Returns the default size, or the first option if a person cannot pick the default. */
function getFirstPageSize({ pageSizeOptions = [] }: DataTableProps): number {
  const sizes = pageSizeOptions.map((option) =>
    typeof option === "object" ? option.value : option,
  );
  if (sizes.includes(DEFAULT_PAGE_SIZE)) return DEFAULT_PAGE_SIZE;
  return sizes[0] ?? DEFAULT_PAGE_SIZE;
}

/** Returns the state of the pages from the initial state. */
export function getPaginationInitialState(
  input: InitialStateInput,
): PaginationState {
  const initial = input.initialState.pagination;
  return {
    paginationModel: {
      page: 0,
      pageSize: getFirstPageSize(input.props),
      ...initial?.paginationModel,
    },
    rowCount: initial?.rowCount ?? null,
    paginationMeta: initial?.meta ?? {},
    fittingPageSize: null,
  };
}

function createCountModel(table: Table) {
  const { getState, getProps, setState } = table.store;
  return createModel(table, {
    readProp: () => getProps().rowCount,
    readState: () => getState().rowCount ?? UNKNOWN_COUNT,
    writeState: (rowCount) => setState({ rowCount }),
    onChange: (count) => getProps().onRowCountChange?.(count),
    event: { name: "rowCountChange", toParams: (count) => count },
  });
}

function createMetaModel(table: Table) {
  const { getState, getProps, setState } = table.store;
  return createModel<object, PaginationMeta, "paginationMetaChange">(table, {
    readProp: () => getProps().paginationMeta,
    readState: () => getState().paginationMeta,
    writeState: (paginationMeta) => setState({ paginationMeta }),
    onChange: (meta) => getProps().onPaginationMetaChange?.(meta),
    event: { name: "paginationMetaChange", toParams: (meta) => meta },
  });
}

function createApi(
  table: Table,
  pages: Pages,
  confirmedPage: Pick<ConfirmedPage, "get" | "forgetEnd">,
): PaginationApi {
  const count = createCountModel(table);
  const meta = createMetaModel(table);
  return {
    getPaginationModel: pages.get,
    setPaginationModel: pages.set,
    setPage: (page) => pages.set({ ...pages.get(), page }),
    setPageSize: pages.setPageSize,
    setRowCount: count.set,
    getPaginationMeta: meta.get,
    setPaginationMeta(next) {
      // Before the check, because an equal value from the app or a server is not the table's mark.
      confirmedPage.forgetEnd(next);
      if (next.hasNextPage !== meta.get().hasNextPage) meta.set(next);
    },
    getRowCount() {
      const loadedCount = selectPagedRows(table).count;
      if (!isPagedByServer(table)) return loadedCount;
      const known = count.get();
      if (known >= 0) return known;
      if (meta.get().hasNextPage !== false) return UNKNOWN_COUNT;
      if (!hasPages(table)) return loadedCount;
      const { page, pageSize } = confirmedPage.get();
      // A later page without rows does not tell where the rows end.
      const isOpen = page > 0 || isTableLoading(table);
      if (loadedCount === 0 && isOpen) return UNKNOWN_COUNT;
      // Without a next page, the rows up to this page are all rows.
      return page * pageSize + loadedCount;
    },
  };
}

const selectPageRowIds = createSelector(
  (table: Table) => {
    const isWhole = !hasPages(table) || isPagedByServer(table);
    const model = isWhole ? null : table.api.getPaginationModel();
    return { rows: selectPagedRows(table), model };
  },
  ({ rows, model }) => {
    if (model == null || model.pageSize <= 0) return rows.ids;
    return getPageRowIds(rows, model.page, model.pageSize);
  },
);

/** Creates the pages: the model, the number of rows and the rows of the current page. */
export default function createPagination(
  table: Table,
): FeaturePart<PaginationApi, "pageRowIds" | "confirmedPage"> {
  const order = createOrderWatch(table);
  const pages = createPages(table, order);
  const confirmedPage = createConfirmedPage(table, pages);
  const pageFit = createPageFit(table, pages);
  const api = createApi(table, pages, confirmedPage);
  // Each event comes after the state holds the new value.
  table.events.subscribe("resize", pageFit.fit);
  table.events.subscribe("densityChange", pageFit.fit);
  // Other columns can need more or fewer rows of group titles.
  table.events.subscribe("columnVisibilityModelChange", pageFit.fit);
  table.events.subscribe("computedColumnsChange", pageFit.fit);
  table.events.subscribe("pivotActiveChange", pageFit.fit);
  table.events.subscribe("pivotModelChange", pageFit.fit);
  // The old page would show rows from the middle of the new order. The search is a filter too.
  const goToFirstPage = () => api.setPage(0);
  table.events.subscribe("sortModelChange", (model) => {
    if (order.takeSort(model)) goToFirstPage();
  });
  table.events.subscribe("filterModelChange", (model) => {
    if (order.takeFilter(model)) goToFirstPage();
  });

  return {
    api,
    selectors: {
      pageRowIds: () => selectPageRowIds(table),
      confirmedPage: confirmedPage.get,
    },
    onPropsChange(previous) {
      // First, because another page size changes the model, and the new rows belong to the old one.
      confirmedPage.note();
      pageFit.fit();
      const { rowCount, paginationModel } = table.store.getProps();
      const isLost = previous.rowCount !== undefined && rowCount === undefined;
      if (isLost && isPagedByServer(table)) goToFirstPage();
      // An app that passes a page together with a filter wants that page, for example from a link.
      const hasNewPage =
        previous.paginationModel?.page !== paginationModel?.page;
      const hasNewOrder = order.takeProps(previous);
      if (!hasNewPage && hasNewOrder) goToFirstPage();
    },
    start() {
      // The first change can already take all rows away, so it is too late to look for them then.
      pages.noteRows();
      confirmedPage.note();
      return table.store.subscribe(() => {
        confirmedPage.note();
        // Before the rest, because another page size can also change which pages exist.
        pageFit.fitNewRows();
        pages.noteRows();
        confirmedPage.goBack();
        pages.leaveMissingPage();
      });
    },
  };
}
