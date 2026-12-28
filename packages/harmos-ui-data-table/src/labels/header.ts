/** The texts of the column titles, their menus and the header filters. */
export interface HeaderLabels {
  columnMenu: (title: string) => string;
  /** The names of the buttons that scroll the titles above the cards. */
  previousColumns: string;
  nextColumns: string;
  /** No part of the table shows this text. The key stays, so the labels of an app keep their type. */
  sortAndColumns: string;
  /** The name of the button that opens the sort menu of the cards. */
  sortRows: string;
  sortAscending: string;
  sortDescending: string;
  unsort: string;
  pinToStart: string;
  pinToEnd: string;
  unpin: string;
  filterColumn: string;
  hideColumn: string;
  manageColumns: string;
  autosizeColumn: string;
  groupBy: (title: string) => string;
  stopGroupingBy: (title: string) => string;
  /** The title of the choice of an aggregation. */
  aggregation: string;
  noAggregation: string;
  addComputedColumn: string;
  editComputedColumn: string;
  deleteComputedColumn: string;
  /** The name of the button in a title that shows the number of its filters. */
  activeFilters: (count: number) => string;
  /** Read aloud beside the arrow of a column, if several columns sort. It starts at 1. */
  sortPosition: (position: number) => string;
  /** The name of the mark on a column that a formula fills. */
  computedColumnMark: string;
  /** The name of the mark on a column whose formula is wrong. The problem is a sentence. */
  computedColumnProblem: (problem: string) => string;
  resizeColumn: (title: string) => string;
  /** Read aloud after a resize with the keyboard. The width is in pixels. */
  columnResized: (title: string, width: number) => string;
  /** Read aloud after a move. Both numbers start at 1. */
  columnMoved: (title: string, position: number, count: number) => string;
  /** Read aloud if a key press cannot move the column. */
  columnMoveRejected: (title: string) => string;
  /** The name of the field under a title. */
  headerFilter: (title: string) => string;
  headerFilterOperator: (title: string) => string;
  clearHeaderFilter: (title: string) => string;
}

export const HEADER_LABELS: HeaderLabels = {
  columnMenu: (title) => `${title} column menu`,
  previousColumns: "Previous columns",
  nextColumns: "Next columns",
  sortAndColumns: "Sort and columns",
  sortRows: "Sort",
  sortAscending: "Sort ascending",
  sortDescending: "Sort descending",
  unsort: "Unsort",
  pinToStart: "Pin to start",
  pinToEnd: "Pin to end",
  unpin: "Unpin",
  filterColumn: "Filter",
  hideColumn: "Hide column",
  manageColumns: "Manage columns",
  autosizeColumn: "Autosize column",
  groupBy: (title) => `Group by ${title}`,
  stopGroupingBy: (title) => `Stop grouping by ${title}`,
  aggregation: "Aggregation",
  noAggregation: "None",
  addComputedColumn: "Add computed column",
  editComputedColumn: "Edit computed column",
  deleteComputedColumn: "Delete computed column",
  activeFilters: (count) =>
    count === 1 ? "1 active filter" : `${count} active filters`,
  sortPosition: (position) => `Sort level ${position}`,
  computedColumnMark: "Computed column",
  computedColumnProblem: (problem) =>
    `Computed column with a problem: ${problem}`,
  resizeColumn: (title) => `Resize ${title}`,
  columnResized: (title, width) => `${title} is ${width} pixels wide`,
  columnMoved: (title, position, count) =>
    `${title} moved to position ${position} of ${count}`,
  columnMoveRejected: (title) => `${title} cannot move there`,
  headerFilter: (title) => `Filter ${title}`,
  headerFilterOperator: (title) => `Operator for ${title}`,
  clearHeaderFilter: (title) => `Clear the filter of ${title}`,
};
