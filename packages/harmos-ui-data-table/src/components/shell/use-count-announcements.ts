import { useEffect, useEffectEvent } from "react";

import createSelector from "../../core/create-selector";
import { type Table } from "../../core/table";
import { useTable } from "../../core/table-context";
import isTableLoading from "../../core/utils/is-table-loading";
import { type PaginationModel } from "../../features/pagination/types";
import {
  hasPages,
  isPagedByServer,
  isSameModel,
} from "../../features/pagination/utils/create-pages";
import selectPageRange from "../../features/pagination/utils/select-page-range";
import selectPagedRows from "../../features/pagination/utils/select-paged-rows";
import selectSelectedCount from "../../features/selection/utils/select-selected-count";
import { useAnnounce } from "./shell-context";
import useLabels from "./use-labels";

/** Returns a check whether the number of selected rows changed since its last call. */
function watchSelectedCount(table: Table): () => boolean {
  let last: number | null = null;
  function takeChange() {
    // A load can take the rows away for a moment, and their selection counts again after it.
    const hasRows = selectPagedRows(table).count > 0;
    if (!hasRows && isTableLoading(table)) return false;
    const count = selectSelectedCount(table);
    const hasChanged = last != null && count !== last;
    last = count;
    return hasChanged;
  }
  takeChange();
  return takeChange;
}

/** Returns the sort as text, because an app often passes an equal sort as a new object. */
const selectSortText = createSelector(
  (table: Table) => ({ sortModel: table.api.getSortModel() }),
  ({ sortModel }) => JSON.stringify(sortModel),
);

/** Watches the page whose rows show. `takeChange` returns whether to say its range. */
function watchPage(table: Table) {
  const { api, events, selectors, store } = table;
  let last = selectors.confirmedPage();
  let lastRows = store.getState().rowsById;
  let lastSort = selectSortText(table);
  /** The page that a new sort opens. It shows later if a server or the app has to answer first. */
  let sortedPage: PaginationModel | null = null;

  // The event of a page that a sort opens comes before `takeChange` sees the sort.
  const stop = events.subscribe("paginationModelChange", (model) => {
    sortedPage = selectSortText(table) === lastSort ? null : model;
  });

  function takeChange() {
    const sort = selectSortText(table);
    const requested = api.getPaginationModel();
    // An app that controls both models can pass the new page together with the new sort.
    if (sort !== lastSort && !isSameModel(requested, last)) {
      sortedPage = requested;
    }
    lastSort = sort;
    if (!hasPages(table) || isTableLoading(table)) return false;
    if (selectPagedRows(table).count === 0) return false;
    const page = selectors.confirmedPage();
    const { rowsById } = store.getState();
    const isSamePage = isSameModel(page, last);
    // A request starts a moment after the model changes. Until then, the old rows still show.
    const hasOldRows = isPagedByServer(table) && rowsById === lastRows;
    if (!isSamePage && hasOldRows) return false;

    // `autoPageSize` follows the height of the table, for example right after the mount.
    const isFit =
      store.getProps().autoPageSize === true && page.pageSize !== last.pageSize;
    const isSorted = sortedPage != null && isSameModel(page, sortedPage);
    last = page;
    lastRows = rowsById;
    if (isSamePage) return false;
    sortedPage = null;
    return !isFit && !isSorted;
  }
  return { stop, takeChange };
}

/**
 * Tells a screen reader how many rows are selected and which rows a new page shows. After a sort
 * that opens the first page, the text of the sort is enough. Use it once per table.
 */
export default function useCountAnnouncements(): void {
  const table = useTable();
  const announce = useAnnounce();
  const { selectedRows, displayedRows } = useLabels();

  const announceChanges = useEffectEvent(
    (hasNewCount: boolean, hasNewPage: boolean) => {
      const { estimatedRowCount, hideFooterSelectedRowCount } =
        table.store.getProps();
      const texts: Array<string> = [];
      if (hasNewCount && hideFooterSelectedRowCount !== true) {
        texts.push(selectedRows(selectSelectedCount(table)));
      }
      if (hasNewPage) {
        const { from, to, count } = selectPageRange(table);
        const estimated = estimatedRowCount ?? null;
        texts.push(displayedRows({ from, to, count, estimated }));
      }
      // A page of a server can also drop the selection, and a second call would replace the first.
      if (texts.length > 0) announce(texts.join(". "));
    },
  );

  // It depends only on the table, because a new look or language must not forget the last page.
  useEffect(() => {
    const takeCountChange = watchSelectedCount(table);
    const page = watchPage(table);
    const stopStore = table.store.subscribe(() =>
      announceChanges(takeCountChange(), page.takeChange()),
    );
    return () => {
      stopStore();
      page.stop();
    };
  }, [table]);
}
