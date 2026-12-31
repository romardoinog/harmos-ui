import { type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import { type DataTableProps } from "../../types/props";

const selectProps = (table: Table) => table.store.getProps();

/**
 * Returns the props of the app, after the theme. The part renders again with every render of the
 * app, so a row and a cell read a single prop with `useTableValue` instead.
 */
export default function useTableProps(): DataTableProps {
  return useTableValue(selectProps);
}
