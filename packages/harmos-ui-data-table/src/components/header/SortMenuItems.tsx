import { MenuItem } from "@romardoinog/harmos-ui/Menu";

import { useTable, useTableValue } from "../../core/table-context";
import { type SortDirection } from "../../features/sorting/types";
import canPersonSort from "../../features/sorting/utils/can-person-sort";
import getSortingOrder from "../../features/sorting/utils/get-sorting-order";
import { type ColumnState } from "../../types/column";
import useLabels from "../shell/use-labels";
import useTableProps from "../shell/use-table-props";
import { SortIcon, UnsortIcon } from "./menu-icons";

/** The items of the column menu that sort by a column, and that stop it. */
export default function SortMenuItems({
  column: { field },
}: {
  column: ColumnState;
}) {
  const { api } = useTable();
  const labels = useLabels();
  const props = useTableProps();
  const isSortable = useTableValue((table) => canPersonSort(table, field));
  const items = useTableValue((table) => table.api.getSortModel());
  const order = useTableValue((table) => getSortingOrder(table, field));
  if (!isSortable) return null;

  const current = items.find((item) => item.field === field)?.sort ?? null;
  const isAdded =
    props.multipleColumnsSortingMode === "always" || current != null;
  const offers = (direction: SortDirection | null) =>
    direction !== current && order.includes(direction);
  // A column that sorts already keeps its place among the others.
  const sort = (direction: SortDirection | null) =>
    api.sortColumn(field, direction, isAdded);
  return (
    <>
      {offers("asc") ? (
        <MenuItem icon={<SortIcon />} onClick={() => sort("asc")}>
          {labels.sortAscending}
        </MenuItem>
      ) : null}
      {offers("desc") ? (
        <MenuItem
          icon={<SortIcon className="rotate-180" />}
          onClick={() => sort("desc")}
        >
          {labels.sortDescending}
        </MenuItem>
      ) : null}
      {offers(null) ? (
        <MenuItem icon={<UnsortIcon />} onClick={() => sort(null)}>
          {labels.unsort}
        </MenuItem>
      ) : null}
    </>
  );
}
