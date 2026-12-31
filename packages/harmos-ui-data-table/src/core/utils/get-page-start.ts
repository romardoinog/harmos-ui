import { type Table } from "../table";

/**
 * Returns the number of rows on the pages ahead of the current one. `api.scrollToIndexes` counts
 * them, and an index in `pageRowIds` does not.
 */
export default function getPageStart(table: Table): number {
  const { selectors, api, store } = table;
  const { paginationMode, dataSource, lazyLoading } = store.getProps();
  // A list that loads while it scrolls has no pages.
  if (dataSource != null && lazyLoading === true) return 0;
  if (dataSource != null || paginationMode === "server") {
    const { page, pageSize } = api.getPaginationModel();
    return page * Math.max(0, pageSize);
  }
  const [firstId] = selectors.pageRowIds();
  if (firstId === undefined) return 0;
  return selectors.visibleRowIds().indexOf(firstId);
}
