import createSelector from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import { hasPages, isPagedByServer, type Pages } from "./create-pages";
import getFittingPageSize, { type FirstRows } from "./get-fitting-page-size";
import selectPagedRows from "./select-paged-rows";

/** Keeps the page size of `autoPageSize` right. */
export interface PageFit {
  /** Sets the page size again, for example after a new size of the table. */
  fit: () => void;
  /** Sets it again only if the rows or their measured heights are new. */
  fitNewRows: () => void;
}

const NO_ROWS: FirstRows = { ids: [], rows: new Map() };

/** Returns the top-level rows that the table has. With pages of a server, they are one page. */
const selectLoadedRows = createSelector(
  (table: Table) => ({
    paged: selectPagedRows(table),
    rows: table.selectors.sourceRows(),
  }),
  ({ paged: { ids, starts, end }, rows }): FirstRows => {
    if (starts == null) return { ids: ids.slice(0, end), rows };
    const topIds: Array<RowId> = [];
    for (const start of starts) {
      const id = ids[start];
      if (id !== undefined) topIds.push(id);
    }
    return { ids: topIds, rows };
  },
);

/** Whether a list starts with all ids of another one. */
function startsWith(ids: ReadonlyArray<RowId>, first: ReadonlyArray<RowId>) {
  if (first.length > ids.length) return false;
  for (let i = 0, len = first.length; i < len; i++) {
    if (ids[i] !== first[i]) return false;
  }
  return true;
}

/** Returns the known first rows of a server after it sent the rows of a page. */
function addLoadedRows(
  known: FirstRows | null,
  loaded: FirstRows,
  isFirstPage: boolean,
): FirstRows | null {
  if (loaded.ids.length === 0) return known;
  if (known == null) return loaded;
  if (!startsWith(known.ids, loaded.ids)) return isFirstPage ? loaded : known;
  const rows = new Map<RowId, object>();
  for (const id of known.ids) {
    const row = loaded.rows.get(id) ?? known.rows.get(id) ?? null;
    if (row != null) rows.set(id, row);
  }
  return { ids: known.ids, rows };
}

/**
 * Creates the function that returns the rows to fit. A server sends only as many rows as fit, so the
 * function keeps the row that did not fit. Without that row, the next fit would add it again, and
 * the table would ask the server for two page sizes in turn.
 */
function createFirstRows(table: Table, pages: Pick<Pages, "get">) {
  let known: FirstRows | null = null;
  let lastLoaded: FirstRows | null = null;
  return (): FirstRows => {
    // A list without pages asks for rows in blocks, whose size must not follow the loaded rows.
    if (!hasPages(table)) return NO_ROWS;
    const loaded = selectLoadedRows(table);
    if (!isPagedByServer(table)) return loaded;
    if (loaded !== lastLoaded) {
      lastLoaded = loaded;
      known = addLoadedRows(known, loaded, pages.get().page === 0);
    }
    return known ?? loaded;
  };
}

/** Connects the page size with the space for the rows and with their heights. */
export default function createPageFit(
  table: Table,
  pages: Pick<Pages, "get" | "setFittingSize">,
): PageFit {
  const { getState, getProps } = table.store;
  const getFirstRows = createFirstRows(table, pages);
  let fittedRows: FirstRows | null = null;
  let fittedHeights = getState().measuredRowHeights;

  function fit() {
    if (getProps().autoPageSize !== true) return;
    fittedRows = getFirstRows();
    fittedHeights = getState().measuredRowHeights;
    const pageSize = getFittingPageSize(table, fittedRows);
    if (pageSize != null) pages.setFittingSize(pageSize);
  }

  return {
    fit,
    fitNewRows() {
      if (getProps().autoPageSize !== true) return;
      const isFitted =
        getFirstRows() === fittedRows &&
        getState().measuredRowHeights === fittedHeights;
      if (!isFitted) fit();
    },
  };
}
