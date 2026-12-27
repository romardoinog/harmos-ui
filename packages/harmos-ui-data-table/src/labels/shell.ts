/** The texts of the frame, the footer and the selection, and the ones that several parts share. */
export interface ShellLabels {
  /** The button that empties a field, in an editor and in a filter. */
  clearValue: string;
  previousPage: string;
  nextPage: string;
  rowsPerPage: string;
  /** The name of the page size -1. */
  allRowsPerPage: string;
  selectRow: string;
  unselectRow: string;
  selectAllRows: string;
  unselectAllRows: string;
  /** The title of the column with the checkboxes. */
  selectionColumn: string;
  /** The count is -1 if the number of rows is unknown. */
  displayedRows: (range: {
    from: number;
    to: number;
    count: number;
    /** The guess of the app for an unknown count. Null without one. */
    estimated: number | null;
  }) => string;
  /** The number of rows of a table without pages or with a single one. */
  totalRows: (count: number) => string;
  selectedRows: (count: number) => string;
  /** Read aloud after a sort. The direction is null if the sort went away. */
  sortedBy: (title: string, direction: "asc" | "desc" | null) => string;
  /** Turns a number of the table itself into a text, for example a page number. */
  formatNumber: (value: number) => string;
}

const formatNumber = (value: number) => value.toLocaleString("en-US");

export const SHELL_LABELS: ShellLabels = {
  clearValue: "Clear",
  previousPage: "Previous page",
  nextPage: "Next page",
  rowsPerPage: "Rows per page",
  allRowsPerPage: "All",
  selectRow: "Select row",
  unselectRow: "Unselect row",
  selectAllRows: "Select all rows",
  unselectAllRows: "Unselect all rows",
  selectionColumn: "Selection",
  displayedRows({ from, to, count, estimated }) {
    const range = `${formatNumber(from)}–${formatNumber(to)}`;
    if (count >= 0) return `${range} of ${formatNumber(count)}`;
    if (estimated != null && estimated > to) {
      return `${range} of around ${formatNumber(estimated)}`;
    }
    return `${range} of more than ${formatNumber(to)}`;
  },
  totalRows: (count) => (count === 1 ? "1 row" : `${formatNumber(count)} rows`),
  selectedRows: (count) =>
    count === 1 ? "1 row selected" : `${formatNumber(count)} rows selected`,
  sortedBy(title, direction) {
    if (direction == null) return `${title} is not sorted`;
    return direction === "asc"
      ? `Sorted by ${title}, ascending`
      : `Sorted by ${title}, descending`;
  },
  formatNumber,
};
