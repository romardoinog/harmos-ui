import { type RefObject, useRef } from "react";

import { useTable, useTableValue } from "../../core/table-context";
import { type DataTableApi } from "../../types/api";
import { type DataTableState } from "../../types/state";

/**
 * Returns the methods of the table around a part of the app, for example in a slot. `Row` is the
 * row type of that table. A context cannot check it.
 */
export function useDataTable<Row extends object = object>(): DataTableApi<Row>;
export function useDataTable(): DataTableApi {
  return useTable().api;
}

/**
 * Reads one value of the table in a part of the app, and renders again only if it changes.
 * `select` must return the same object while nothing changed.
 *
 * @example
 * const count = useDataTableValue((state) => state.rowSelectionModel.ids.size);
 */
export function useDataTableValue<Value>(
  select: (state: DataTableState, api: DataTableApi) => Value,
): Value {
  return useTableValue(({ store, api }) => select(store.getState(), api));
}

/** Creates the ref for the prop `apiRef`, which gives the app the methods of the table. */
export function useDataTableApiRef<
  Row extends object = object,
>(): RefObject<DataTableApi<Row> | null> {
  return useRef<DataTableApi<Row> | null>(null);
}
