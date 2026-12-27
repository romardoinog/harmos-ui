import createSelector from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import { hasPages } from "./create-pages";
import selectPagedRows from "./select-paged-rows";

/** Which rows of all rows the table shows, for example 1 to 25 of 42. */
export interface PageRange {
  from: number;
  to: number;
  /** -1 if the number of rows is unknown. */
  count: number;
  /** Whether neither a row nor a count tells the range, for example during the first load. */
  isMissing: boolean;
}

/**
 * Returns the range of the rows on the screen, also while another page loads. Without rows, it is the
 * range of the requested page, whose skeleton rows show.
 */
const selectPageRange = createSelector(
  (table: Table) => {
    const loadedCount = selectPagedRows(table).count;
    const { api, selectors } = table;
    const hasRows = loadedCount > 0;
    return {
      model: hasRows ? selectors.confirmedPage() : api.getPaginationModel(),
      hasPages: hasPages(table),
      count: api.getRowCount(),
      loadedCount,
    };
  },
  ({ model, count, loadedCount, ...input }): PageRange => {
    const { page, pageSize } = model;
    const first = input.hasPages && pageSize >= 0 ? page * pageSize : 0;
    const isMissing = loadedCount === 0 && count < 0;
    let to = count;
    if (count >= 0) {
      if (pageSize >= 0) to = Math.min(first + pageSize, count);
    } else {
      // Only the loaded rows tell where the page ends. Without them, a full page keeps the place.
      to = first + (isMissing ? Math.max(pageSize, 0) : loadedCount);
    }
    return { from: to === 0 ? 0 : first + 1, to, count, isMissing };
  },
);

export default selectPageRange;
