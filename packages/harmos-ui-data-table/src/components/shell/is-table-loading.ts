import { type Table } from "../../core/table";
import { ROOT_ROW_ID } from "../../features/rows/types";

/** Whether the rows load now: the app says so, or the data source asks for the first rows. */
export default function isTableLoading(table: Table): boolean {
  const { loading = false, lazyLoading, dataSource } = table.store.getProps();
  const { loadingOverride, loadingBranches } = table.store.getState();
  if (loadingOverride ?? loading) return true;
  if (dataSource == null || !loadingBranches.has(ROOT_ROW_ID)) return false;
  // A list that loads while it scrolls shows skeleton rows below the loaded ones.
  return lazyLoading !== true || table.selectors.pageRowIds().length === 0;
}
