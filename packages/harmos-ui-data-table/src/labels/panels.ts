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
  search: string;
  clearSearch: string;
  columns: string;
  filters: string;
  pivot: string;
  export: string;
  exportCsv: string;
  exportExcel: string;
  exportPrint: string;
  /** Read aloud if an export failed. */
  exportFailed: string;
  /** Read aloud if the code of a panel or of the sort menu did not load. */
  openFailed: string;
  density: string;
  densities: Readonly<Record<Density, string>>;
  undo: string;
  redo: string;
  /** Shown in the toolbar while filters are active. The count is 1 or more. */
  filterCount: (count: number) => string;
  /** Shown in the toolbar while a filter or a search is active: the rows that it leaves of all. */
  resultCount: (shown: number, total: number) => string;
  /** The button in the open, empty search of the toolbar. */
  closeSearch: string;
  searchColumns: string;
  showAllColumns: string;
  resetColumns: string;
  noMatchingColumns: string;
  /** The name of the handle that moves a column in the columns panel. */
  movePanelColumn: (title: string) => string;
  /** Explains the keys of that handle to a screen reader. */
  movePanelColumnHint: string;
  addFilter: string;
  removeAllFilters: string;
  removeFilter: string;
  filterColumnField: string;
  filterOperator: string;
  filterValue: string;
  filterLogic: string;
  and: string;
  or: string;
  anyValue: string;
  /** Shown under the `isAnyOf` field of a text or a number. */
  typeToAddValue: string;
  /** The button that takes a value out of that field. */
  removeValue: (value: string) => string;
  operators: Readonly<Record<KnownOperator, string>>;
  /** The names of the built-in functions, also in the column menu. */
  aggregationFunctions: Readonly<Record<KnownAggregation, string>>;
  usePivot: string;
  pivotFields: string;
  pivotRows: string;
  pivotColumns: string;
  pivotValues: string;
  searchFields: string;
  noMatchingFields: string;
  /** Shown in an area of the pivot panel without fields. */
  emptyPivotArea: string;
  /** The name of the menu of a field in the pivot panel. */
  pivotFieldMenu: (title: string) => string;
  addToRows: string;
  addToColumns: string;
  addToValues: string;
  moveUp: string;
  moveDown: string;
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
