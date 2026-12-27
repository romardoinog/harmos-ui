import { type Table } from "../../core/table";
import showsCards from "../../core/utils/shows-cards";
import selectGroupPaths from "../../features/columns/utils/select-group-paths";
import { type ColumnState } from "../../types/column";

/**
 * Returns the title of a column. The cards have no row for the column groups, and only they tell
 * the columns of a pivot apart, so there the title names them too: `Small · Hot · Cups`.
 */
export default function getColumnTitle(
  table: Table,
  { field, headerName }: ColumnState,
): string {
  if (!showsCards(table) || !table.api.isPivotActive()) return headerName;
  const titles: Array<string> = [];
  for (const group of selectGroupPaths(table).get(field) ?? []) {
    titles.push(group.headerName ?? group.groupId);
  }
  return [...titles, headerName].join(" · ");
}

/** Returns the title of the column with a field, or null if the table has no such column. */
export function getFieldTitle(table: Table, field: string): string | null {
  const column = table.api.getColumn(field);
  return column == null ? null : getColumnTitle(table, column);
}
