import createSelector from "../../core/create-selector";
import { type Table } from "../../core/table";
import { type RowId } from "../../features/rows/types";

/**
 * Returns the index of each row of the page by its id. It reads every row of the page once after a
 * change of their order, so call it only when an index is needed.
 */
const selectPageRowIndexes = createSelector(
  (table: Table) => ({ rowIds: table.selectors.pageRowIds() }),
  ({ rowIds }): ReadonlyMap<RowId, number> => {
    const indexes = new Map<RowId, number>();
    for (let i = 0, len = rowIds.length; i < len; i++) {
      const id = rowIds[i];
      if (id !== undefined) indexes.set(id, i);
    }
    return indexes;
  },
);

export default selectPageRowIndexes;
