import { type Table } from "../../../core/table";
import { type SortDirection } from "../types";

const DEFAULT_SORTING_ORDER: ReadonlyArray<SortDirection | null> = [
  "asc",
  "desc",
  null,
];

/**
 * Returns the directions that a person can give a column: its own `sortingOrder`, else the one of
 * the table. Null stands for no sort.
 */
export default function getSortingOrder(
  { api, store }: Table,
  field: string,
): ReadonlyArray<SortDirection | null> {
  return (
    api.getColumn(field)?.sortingOrder ??
    store.getProps().sortingOrder ??
    DEFAULT_SORTING_ORDER
  );
}
