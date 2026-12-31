import { type AGGREGATION_FUNCTIONS } from "../features/aggregation/functions";
import { type Density } from "../features/row-layout/types";
import { SHELL_LABELS } from "./shell";

/** The operators that the table knows. An operator of the app brings its own `label`. */
export type KnownOperator =
  | "contains"
  | "doesNotContain"
  | "equals"
  | "doesNotEqual"
  | "startsWith"
  | "endsWith"
  | "isEmpty"
  | "isNotEmpty"
  | "isAnyOf"
  | "is"
  | "not"
  | "after"
  | "onOrAfter"
  | "before"
  | "onOrBefore"
  | "="
  | "!="
  | ">"
  | ">="
  | "<"
  | "<=";

/** The functions of a table without `aggregationFunctions`. */
export type KnownAggregation = keyof typeof AGGREGATION_FUNCTIONS;

/** The texts of the toolbar and its panels. */
export interface PanelsLabels {
  /** The search of the toolbar: the placeholder of its field, and the name and tooltip of its button. */
  search: string;
  /** Names the button that empties a search field, in the toolbar and the panels. */
  clearSearch: string;
  /** The button of the toolbar that opens the columns panel, and the name of that panel. */
  columns: string;
  /** The button of the toolbar that opens the filter panel, and the name of that panel. */
  filters: string;
  /** The button of the toolbar that opens the pivot panel, and the name of that panel. */
  pivot: string;
  /** The button of the toolbar that opens the menu with the exports. */
  export: string;
  /** The item of the export menu, or a button of its own, that downloads a CSV file. */
  exportCsv: string;
  /** The item of the export menu, or a button of its own, that downloads an Excel file. */
  exportExcel: string;
  /** The item of the export menu, or a button of its own, that prints the table. */
  exportPrint: string;
  /** Replaces `exportCsv` in a table with a `dataSource`. */
  exportLoadedCsv: string;
  /** Replaces `exportExcel` in a table with a `dataSource`. */
  exportLoadedExcel: string;
  /** Replaces `exportPrint` in a table with a `dataSource`. */
  exportLoadedPrint: string;
  /** Read aloud if an export failed. */
  exportFailed: string;
  /** Read aloud if the code of a panel or of the sort menu did not load. */
  openFailed: string;
  /** The button of the toolbar that opens the menu with `densities`. */
  density: string;
  /** The choices of how much space the rows take, from the least to the most. */
  densities: Readonly<Record<Density, string>>;
  /** The button of the toolbar that takes the last change back. */
  undo: string;
  /** The button of the toolbar that makes a change again after `undo`. */
  redo: string;
  /** Shown in the toolbar while filters are active. The count is 1 or more. */
  filterCount: (count: number) => string;
  /**
   * Shown in the toolbar or above the rows while a pivot is active: the filters on the columns of
   * the app, which do not change the pivot. The count is 1 or more.
   */
  ignoredFilters: (count: number) => string;
  /** Shown in the toolbar while a filter or a search is active: the rows that it leaves of all. */
  resultCount: (shown: number, total: number) => string;
  /** The button in the open, empty search of the toolbar. */
  closeSearch: string;
  /** The placeholder and the name of the search field in the columns panel. */
  searchColumns: string;
  /** The checkbox in the columns panel that shows or hides every column at once. */
  showAllColumns: string;
  /**
   * The button in the columns panel that brings back the order and the visibility that the columns
   * had at the start.
   */
  resetColumns: string;
  /** Shown in the columns panel if no column title has the searched text. */
  noMatchingColumns: string;
  /** The name of the handle that moves a column in the columns panel. */
  movePanelColumn: (title: string) => string;
  /** Explains the keys of that handle to a screen reader. */
  movePanelColumnHint: string;
  /** The button in the filter panel that adds a rule. */
  addFilter: string;
  /** The button in the filter panel that removes every rule that a person can change. */
  removeAllFilters: string;
  /** Names the button that removes one rule of the filter panel, for a screen reader. */
  removeFilter: string;
  /** Names the list of columns in a rule of the filter panel, for a screen reader. */
  filterColumnField: string;
  /** Names the list of operators in a rule of the filter panel, for a screen reader. */
  filterOperator: string;
  /** The placeholder and the name of the field for the value in a rule of the filter panel. */
  filterValue: string;
  /** Names the choice between `and` and `or` in the filter panel, for a screen reader. */
  filterLogic: string;
  /** The choice in the filter panel that shows a row only if it passes every rule. */
  and: string;
  /** The choice in the filter panel that shows a row if it passes at least one rule. */
  or: string;
  /** The first choice in a filter with a list of values. With it, the rule filters nothing. */
  anyValue: string;
  /** Shown under the `isAnyOf` field of a text or a number. */
  typeToAddValue: string;
  /** The button that takes a value out of that field. */
  removeValue: (value: string) => string;
  /**
   * The names of the built-in filter operators in the lists of operators. The tooltip of the filter
   * button puts them between the column title and the value, for example "Name contains Ana".
   */
  operators: Readonly<Record<KnownOperator, string>>;
  /** The names of the built-in functions, also in the column menu. */
  aggregationFunctions: Readonly<Record<KnownAggregation, string>>;
  /** The switch in the pivot panel that shows the table as a pivot table. */
  usePivot: string;
  /** The heading above the fields that the pivot does not use yet, in the pivot panel. */
  pivotFields: string;
  /** The heading of the fields that make the rows of the pivot. `pivotFieldMoved` gets it as `area`. */
  pivotRows: string;
  /**
   * The heading of the fields that make the columns of the pivot. `pivotFieldMoved` gets it as `area`.
   */
  pivotColumns: string;
  /**
   * The heading of the fields that make the values of the pivot. `pivotFieldMoved` gets it as `area`.
   */
  pivotValues: string;
  /** The placeholder and the name of the search field in the pivot panel. */
  searchFields: string;
  /** Shown in the pivot panel if no unused field has the searched text. */
  noMatchingFields: string;
  /** Shown in an area of the pivot panel without fields. */
  emptyPivotArea: string;
  /** The name of the menu of a field in the pivot panel. */
  pivotFieldMenu: (title: string) => string;
  /** The item in the menu of a pivot field that moves the field to the rows. */
  addToRows: string;
  /** The item in the menu of a pivot field that moves the field to the columns. */
  addToColumns: string;
  /** The item in the menu of a pivot field that moves the field to the values. */
  addToValues: string;
  /** The item in the menu of a pivot field that moves the field one place up in its area. */
  moveUp: string;
  /** The item in the menu of a pivot field that moves the field one place down in its area. */
  moveDown: string;
  /** The item in the menu of a pivot field that takes the field out of the pivot. */
  removeField: string;
  /** The name of the checkbox that leaves a field out without removing it. */
  usePivotField: (title: string) => string;
  /** The name of the list of functions of a value field. */
  pivotFunction: (title: string) => string;
  /** Read aloud after a move. The position starts at 1. */
  pivotFieldMoved: (title: string, area: string, position: number) => string;
  /** Read aloud after a field left the pivot. */
  pivotFieldRemoved: (title: string) => string;
}

const { formatNumber, totalRows } = SHELL_LABELS;

export const PANELS_LABELS: PanelsLabels = {
  search: "Search",
  clearSearch: "Clear search",
  columns: "Columns",
  filters: "Filters",
  pivot: "Pivot",
  export: "Export",
  exportCsv: "Download as CSV",
  exportExcel: "Download as Excel",
  exportPrint: "Print",
  exportLoadedCsv: "Download loaded rows as CSV",
  exportLoadedExcel: "Download loaded rows as Excel",
  exportLoadedPrint: "Print loaded rows",
  exportFailed: "The export failed",
  openFailed: "It could not open. Try again.",
  density: "Density",
  densities: {
    compact: "Compact",
    standard: "Standard",
    comfortable: "Comfortable",
  },
  undo: "Undo",
  redo: "Redo",
  filterCount: (count) =>
    count === 1 ? "1 filter" : `${formatNumber(count)} filters`,
  ignoredFilters: (count) =>
    `The pivot ignores ${count === 1 ? "1 filter" : `${formatNumber(count)} filters`}`,
  resultCount: (shown, total) =>
    `${formatNumber(shown)} of ${totalRows(total)}`,
  closeSearch: "Close search",
  searchColumns: "Search columns",
  showAllColumns: "Show or hide all",
  resetColumns: "Reset",
  noMatchingColumns: "No columns match.",
  movePanelColumn: (title) => `Move ${title}`,
  movePanelColumnHint: "Press the up or down arrow key to move the column.",
  addFilter: "Add filter",
  removeAllFilters: "Remove all",
  removeFilter: "Remove filter",
  filterColumnField: "Column",
  filterOperator: "Operator",
  filterValue: "Value",
  filterLogic: "Combine filters",
  and: "And",
  or: "Or",
  anyValue: "Any",
  typeToAddValue: "Press Enter to add the value.",
  removeValue: (value) => `Remove ${value}`,
  operators: {
    contains: "contains",
    doesNotContain: "does not contain",
    equals: "equals",
    doesNotEqual: "does not equal",
    startsWith: "starts with",
    endsWith: "ends with",
    isEmpty: "is empty",
    isNotEmpty: "is not empty",
    isAnyOf: "is any of",
    is: "is",
    not: "is not",
    after: "is after",
    onOrAfter: "is on or after",
    before: "is before",
    onOrBefore: "is on or before",
    "=": "=",
    "!=": "≠",
    ">": ">",
    ">=": "≥",
    "<": "<",
    "<=": "≤",
  },
  aggregationFunctions: {
    sum: "Sum",
    avg: "Average",
    min: "Minimum",
    max: "Maximum",
    size: "Count",
    "size(true)": "Count of yes",
    "size(false)": "Count of no",
  },
  usePivot: "Show as pivot table",
  pivotFields: "Fields",
  pivotRows: "Rows",
  pivotColumns: "Columns",
  pivotValues: "Values",
  searchFields: "Search fields",
  noMatchingFields: "No fields match.",
  emptyPivotArea: "No fields",
  pivotFieldMenu: (title) => `${title} field menu`,
  addToRows: "Add to rows",
  addToColumns: "Add to columns",
  addToValues: "Add to values",
  moveUp: "Move up",
  moveDown: "Move down",
  removeField: "Remove",
  usePivotField: (title) => `Use ${title}`,
  pivotFunction: (title) => `Aggregation of ${title}`,
  pivotFieldMoved: (title, area, position) =>
    `${title} moved to position ${position} of ${area}`,
  pivotFieldRemoved: (title) => `${title} removed`,
};
