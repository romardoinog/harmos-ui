import { type Table } from "../../core/table";
import showsCards from "../../core/utils/shows-cards";
import selectGroupPaths from "../../features/columns/utils/select-group-paths";
import { type ColumnState } from "../../types/column";

/** Returns the title with the groups of a pivot before it, because only they tell its columns apart. */
function addPivotGroups(
  table: Table,
  { field, headerName }: ColumnState,
): string {
  if (!table.api.isPivotActive()) return headerName;
  const titles: Array<string> = [];
  for (const group of selectGroupPaths(table).get(field) ?? []) {
    titles.push(group.headerName ?? group.groupId);
  }
  return [...titles, headerName].join(" · ");
}

/**
 * Returns the title that a column shows. The cards have no row for the column groups, so there the
 * title of a pivot column names them too: `Small · Hot · Cups`.
 */
export default function getColumnTitle(
  table: Table,
  column: ColumnState,
): string {
  return showsCards(table) ? addPivotGroups(table, column) : column.headerName;
}

/**
 * Returns the title of a column for a menu above the rows, or null if the table has no such column.
 * No column group stands beside a menu, so a pivot column has its groups in every layout.
 */
export function getFieldTitle(table: Table, field: string): string | null {
  const column = table.api.getColumn(field);
  return column == null ? null : addPivotGroups(table, column);
}
