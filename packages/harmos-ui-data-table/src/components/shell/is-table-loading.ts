import { type Table } from "../../core/table";
import { ROOT_ROW_ID } from "../../features/rows/types";

/**
 * Whether the rows load now: the app says so, the data source asks for the first rows, or the code
 * that computes the formulas of the table is on its way.
 */
export default function isTableLoading(table: Table): boolean {
  const { loading = false, lazyLoading, dataSource } = table.store.getProps();
  const { loadingOverride, loadingBranches, formulaEngine } =
    table.store.getState();
  if (loadingOverride ?? loading) return true;
  // Without it, the rows would show the text of each formula for a moment. A data source computes
  // no formula, so its rows show the same before and after the code arrives.
  if (formulaEngine === "loading" && dataSource == null) return true;
  if (dataSource == null || !loadingBranches.has(ROOT_ROW_ID)) return false;
  // A list that loads while it scrolls shows skeleton rows below the loaded ones.
  return lazyLoading !== true || table.selectors.pageRowIds().length === 0;
}
