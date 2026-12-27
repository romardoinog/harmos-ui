import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
} from "react";

import { type Table } from "./table";

/** Holds the table for its parts. `DataTable` sets it. */
export const TableContext = createContext<Table | null>(null);

/** Returns the table around a part. It throws outside of a `DataTable`. */
export function useTable(): Table {
  const table = useContext(TableContext);
  if (table == null) {
    throw new Error("Render this part inside of a DataTable.");
  }
  return table;
}

/**
 * Reads one value of the table and renders again only if that value changes. `select` must return
 * the same object while nothing changed, so read a state key, a selector or a single value.
 */
export function useTableValue<Value>(select: (table: Table) => Value): Value {
  const table = useTable();
  const { subscribe } = table.store;
  const getSnapshot = useCallback(() => select(table), [select, table]);
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
