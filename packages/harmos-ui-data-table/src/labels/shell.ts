/** The texts of the frame, the footer and the selection, and the ones that several parts share. */
export interface ShellLabels {
  /** The button that empties a field, in an editor and in a filter. */
  clearValue: string;
  /** Names the button in the footer that opens the page before, for a screen reader. */
  previousPage: string;
  /** Names the button in the footer that opens the next page, for a screen reader. */
  nextPage: string;
  /**
   * Stands in front of the list of page sizes in the footer. On a phone, it does not show, and names
   * the button that opens the list for a screen reader.
   */
  rowsPerPage: string;
  /** The name of the page size -1. */
  allRowsPerPage: string;
  /** Names the checkbox of a row that is not selected, for a screen reader. */
  selectRow: string;
  /** Names the checkbox of a selected row, for a screen reader. */
  unselectRow: string;
  /** Names the checkbox above the rows while not all rows are selected, for a screen reader. */
  selectAllRows: string;
  /** Names the checkbox above the rows while all rows are selected, for a screen reader. */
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
  /**
   * Shown in the footer while rows are selected, and read aloud after the number of selected rows
   * changes. `count` is that number. It is 0 if a person unselects the last row.
   */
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
