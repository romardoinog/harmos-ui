import { type FormulaErrorReason } from "../features/formulas/types";

/** The texts of the column titles, their menus and the header filters. */
export interface HeaderLabels {
  /**
   * Names the column menu for a screen reader, and the button that opens it in a column title and in
   * the columns panel. `title` is the column title.
   */
  columnMenu: (title: string) => string;
  /**
   * No part of the table shows this text or the next two. The keys stay, so the labels of an app keep
   * their type.
   */
  previousColumns: string;
  /** No part of the table shows this text. The key stays, so the labels of an app keep their type. */
  nextColumns: string;
  /** No part of the table shows this text. The key stays, so the labels of an app keep their type. */
  sortAndColumns: string;
  /** The name of the sort menu, and of the button above the rows that opens it. */
  sortRows: string;
  /**
   * The item that puts the smallest value first, in the column menu and the sort menu. In the pivot
   * panel, it names the button that sorts the columns of a field this way.
   */
  sortAscending: string;
  /**
   * The item that puts the largest value first, in the column menu and the sort menu. In the pivot
   * panel, it names the button that sorts the columns of a field this way.
   */
  sortDescending: string;
  /** The item that ends the sort by a column, in the column menu and the sort menu. */
  unsort: string;
  /** The item of the column menu that keeps the column in view at the start edge of the table. */
  pinToStart: string;
  /** The item of the column menu that keeps the column in view at the end edge of the table. */
  pinToEnd: string;
  /** The item of the column menu that lets a pinned column scroll with the others again. */
  unpin: string;
  /** The item of the column menu that opens the filter panel for the column. */
  filterColumn: string;
  /** The item of the column menu that hides the column. */
  hideColumn: string;
  /** The item of the column menu that opens the columns panel. */
  manageColumns: string;
  /** The item of the column menu that fits the width of the column to its content. */
  autosizeColumn: string;
  /** The item of the column menu that groups the rows by the column. `title` is the column title. */
  groupBy: (title: string) => string;
  /** The item of the column menu that ends the grouping by a column. `title` is its title. */
  stopGroupingBy: (title: string) => string;
  /** The title of the choice of an aggregation. */
  aggregation: string;
  /** The choice under `aggregation` in the column menu that shows no result for the column. */
  noAggregation: string;
  /** The button of the toolbar and the item of the column menu that add a computed column. */
  addComputedColumn: string;
  /** The item of the column menu that opens the editor of a computed column. */
  editComputedColumn: string;
  /** The item of the column menu that removes a computed column. */
  deleteComputedColumn: string;
  /** The name of the button in a title that shows the number of its filters. */
  activeFilters: (count: number) => string;
  /** Read aloud beside the arrow of a column, if several columns sort. It starts at 1. */
  sortPosition: (position: number) => string;
  /** The name of the mark on a column that a formula fills. */
  computedColumnMark: string;
  /** The name of the mark on a column whose formula is wrong. The problem is a sentence. */
  computedColumnProblem: (problem: string) => string;
  /**
   * Returns the text of a formula error. `message` is the English text. `reason` names a built-in
   * text, and is null for a text of the app. The English label returns `message`.
   */
  formulaErrorText: (
    message: string,
    reason: FormulaErrorReason | null,
  ) => string;
  /**
   * Names the edge of a column title that a person drags to change the width, for a screen reader.
   * `title` is the column title.
   */
  resizeColumn: (title: string) => string;
  /** Read aloud after a resize with the keyboard. The width is in pixels. */
  columnResized: (title: string, width: number) => string;
  /** Read aloud after a move. Both numbers start at 1. */
  columnMoved: (title: string, position: number, count: number) => string;
  /** Read aloud if a key press cannot move the column. */
  columnMoveRejected: (title: string) => string;
  /** The name of the field under a title. */
  headerFilter: (title: string) => string;
  /**
   * Names the menu of operators of a header filter for a screen reader, and the button that opens it.
   * `title` is the column title.
   */
  headerFilterOperator: (title: string) => string;
  /**
   * Names the button that empties a header filter, for a screen reader. `title` is the column title.
   */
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
  formulaErrorText: (message) => message,
  resizeColumn: (title) => `Resize ${title}`,
  columnResized: (title, width) => `${title} is ${width} pixels wide`,
  columnMoved: (title, position, count) =>
    `${title} moved to position ${position} of ${count}`,
  columnMoveRejected: (title) => `${title} cannot move there`,
  headerFilter: (title) => `Filter ${title}`,
  headerFilterOperator: (title) => `Operator for ${title}`,
  clearHeaderFilter: (title) => `Clear the filter of ${title}`,
};
