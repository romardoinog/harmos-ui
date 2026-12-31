import createSelector from "../../core/create-selector";
import { type Table } from "../../core/table";
import { type RowId } from "../../features/rows/types";
import { selectHeadSizes } from "./head-sizes";

const NO_ROWS: ReadonlyArray<object> = [];

/** The numbers of rows for `aria-rowcount` and `aria-rowindex`, which count every page. */
export interface RowCounts {
  topIds: ReadonlyArray<RowId>;
  bottomIds: ReadonlyArray<RowId>;
  /** The `aria-rowindex` of the first pinned row at the top. */
  topStart: number;
  /** The `aria-rowindex` of the first row of the page. */
  pageStart: number;
  /** The `aria-rowindex` of the first pinned row at the bottom. */
  bottomStart: number;
  /** -1 if the server does not know the number of rows. */
  total: number;
}

/** Counts the titles, the pinned rows and the rows of every page. */
export const selectRowCounts = createSelector(
  (table: Table) => {
    const { pinnedRows, paginationMode, dataSource, lazyLoading } =
      table.store.getProps();
    const isServer = dataSource != null || paginationMode === "server";
    return {
      isServer,
      hasServerPages: isServer && lazyLoading !== true,
      pinnedRows,
      headRowCount: selectHeadSizes(table).rowCount,
      pages: table.api.getPaginationModel(),
      rowCount: table.api.getRowCount(),
      pageIds: table.selectors.pageRowIds(),
      visibleIds: table.selectors.visibleRowIds(),
    };
  },
  ({ pinnedRows, headRowCount, pageIds, visibleIds, ...input }, { api }) => {
    const topIds = (pinnedRows?.top ?? NO_ROWS).map((row) => api.getRowId(row));
    const bottomIds = (pinnedRows?.bottom ?? NO_ROWS).map((row) =>
      api.getRowId(row),
    );
    const [firstId] = pageIds;
    let before = firstId === undefined ? 0 : visibleIds.indexOf(firstId);
    let count = visibleIds.length;
    if (input.isServer) {
      const { page, pageSize } = input.pages;
      before = input.hasServerPages ? page * Math.max(0, pageSize) : 0;
      // The open groups of a server add rows that its count leaves out.
      count = Math.max(input.rowCount, before + pageIds.length);
    }
    const topStart = headRowCount + 1;
    const pageStart = topStart + topIds.length + before;
    const bottomStart = topStart + topIds.length + count;
    const isUnknown = input.isServer && input.rowCount < 0;
    const total = isUnknown ? -1 : bottomStart + bottomIds.length - 1;
    return {
      topIds,
      bottomIds,
      topStart,
      pageStart,
      bottomStart,
      total,
    } satisfies RowCounts;
  },
);
