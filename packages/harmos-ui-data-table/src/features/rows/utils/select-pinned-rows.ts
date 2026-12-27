import createSelector from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import { type RowId } from "../types";
import getRowsById from "./get-rows-by-id";

/** Returns the pinned rows by id, with their updates. They are not part of `rowsById`. */
const selectPinnedRows = createSelector(
  (table: Table) => ({
    pinnedRows: table.store.getProps().pinnedRows,
    override: table.store.getState().pinnedRowsOverride,
  }),
  ({ pinnedRows, override }, table): ReadonlyMap<RowId, object> => {
    if (override != null) return override;
    const { top = [], bottom = [] } = pinnedRows ?? {};
    return getRowsById(table.store.getProps(), [...top, ...bottom]);
  },
);

export default selectPinnedRows;
