import { type Table } from "../../../core/table";

/** Whether a person can sort by a column. `api.sortColumn` works for every column. */
export default function canPersonSort(
  { api, store }: Table,
  field: string,
): boolean {
  if (store.getProps().disableColumnSorting === true) return false;
  const column = api.getColumn(field);
  if (column == null || column.type === "actions") return false;
  return column.sortable !== false;
}
