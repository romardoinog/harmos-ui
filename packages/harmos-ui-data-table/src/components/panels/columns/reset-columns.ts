import { type Table } from "../../../core/table";
import dropDamagedState from "../../../core/utils/drop-damaged-state";
import getOrderedFields from "../../../features/columns/utils/get-ordered-fields";
import selectAddedColumns from "../../../features/columns/utils/select-added-columns";

/** Gives the columns the visibility and the order that the table started with. */
export default function resetColumns(table: Table): void {
  const { api, selectors, store } = table;
  const { initialState, columnVisibilityModel } = store.getProps();
  const start = dropDamagedState(initialState).columns ?? {};
  let startVisibility = start.columnVisibilityModel ?? {};
  // While the app controls the model, the state keeps the one that the table started with.
  if (columnVisibilityModel != null) {
    startVisibility = store.getState().columnVisibilityModel;
  }
  const fields = getOrderedFields(
    selectAddedColumns(table).map((column) => column.field),
    selectors.sourceColumns().map((column) => column.field),
    start.orderedFields ?? [],
  );
  store.batch(() => {
    api.setColumnVisibilityModel(startVisibility);
    // One move per column, so that the app hears about each new place.
    for (let index = 0, len = fields.length; index < len; index++) {
      api.setColumnIndex(fields[index] ?? "", index);
    }
  });
}
