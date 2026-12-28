/** The texts of the rows, the groups and the states without rows. */
export interface RowsLabels {
  /** Names the line or the circle that shows while rows load, for a screen reader. */
  loading: string;
  /** Shown in place of the rows if no column is visible, and read aloud. */
  noColumns: string;
  /** The button of the state without columns. */
  showColumns: string;
  /** Shown in place of the rows if the table has none, and read aloud. */
  noRows: string;
  /** Shown in place of the rows if the search or the filters hide all of them, and read aloud. */
  noResults: string;
  /** Shown in a pivot table without fields for its rows, columns or values. */
  emptyPivot: string;
  /** Shown if the data source failed. */
  loadError: string;
  /** The button beside `loadError` that asks the data source for the rows again. */
  retry: string;
  /** Names the button that opens the detail panel of a row, for a screen reader. */
  expandDetails: string;
  /** Names the button that closes the detail panel of a row, for a screen reader. */
  collapseDetails: string;
  /** The title of the column with the detail buttons. */
  detailColumn: string;
  /** Names the arrow button that shows the rows under a group or a parent, for a screen reader. */
  expandGroup: string;
  /** Names the arrow button that hides the rows under a group or a parent, for a screen reader. */
  collapseGroup: string;
  /** The title of the column with the groups or the tree. */
  groupColumn: string;
  /** Stands in the column of the groups, in a row with the totals of a group or of the table. */
  total: string;
  /**
   * Names the drag handle of a row for a screen reader. In a table with groups or tree data, it is
   * also the tooltip.
   */
  moveRow: string;
  /** Explains the keys on the drag handle of a row. */
  moveRowKeys: string;
  /** The title of the column with the drag handles. */
  reorderColumn: string;
  /** Read aloud after a move. Both numbers start at 1. */
  rowMoved: (position: number, count: number) => string;
  /** Read aloud if a move is not allowed. */
  rowNotMoved: string;
  /** Read aloud if a person stops the drag of a row, for example with Escape. */
  rowMoveCanceled: string;
  /**
   * The value true: the choice in a filter, the result in a formula preview, and the word that a
   * screen reader reads for the tick in a cell.
   */
  yes: string;
  /**
   * The value false: the choice in a filter, the result in a formula preview, and the word that a
   * screen reader reads for the cross in a cell.
   */
  no: string;
  /** The name of the menu with the other actions of a row. */
  moreActions: string;
  /** Names the button in a `longText` cell that opens the whole text, for a screen reader. */
  showFullText: string;
  /** Shown for the values of a `multiSelect` cell that do not fit. */
  moreValues: (count: number) => string;
  /** Read aloud after `moreValues`, on the button that shows them. */
  showAllValues: string;
}

export const ROWS_LABELS: RowsLabels = {
  loading: "Loading",
  noColumns: "No columns",
  showColumns: "Manage columns",
  noRows: "No rows",
  noResults: "No rows match the search or the filters.",
  emptyPivot:
    "Add fields to the rows, columns and values to see a pivot table.",
  loadError: "The rows could not load.",
  retry: "Try again",
  expandDetails: "Show details",
  collapseDetails: "Hide details",
  detailColumn: "Details",
  expandGroup: "Show children",
  collapseGroup: "Hide children",
  groupColumn: "Group",
  total: "Total",
  moveRow: "Move row",
  moveRowKeys: "Drag the row, or press Alt and an arrow key",
  reorderColumn: "Move",
  rowMoved: (position, count) =>
    `Row moved to position ${position} of ${count}`,
  rowNotMoved: "The row cannot move there",
  rowMoveCanceled: "Move cancelled",
  yes: "Yes",
  no: "No",
  moreActions: "More actions",
  showFullText: "Show the full text",
  moreValues: (count) => `+${count}`,
  showAllValues: "Show all values",
};
