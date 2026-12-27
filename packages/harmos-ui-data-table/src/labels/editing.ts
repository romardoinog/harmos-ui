/** The texts of the editors, the fill handle, the formulas and the computed columns. */
export interface EditingLabels {
  /** The name of the editor in a cell. */
  editCell: (title: string) => string;
  emptyOption: string;
  /** Shown if no option matches the typed text. */
  noOptions: string;
  openOptions: string;
  /** The name of the circle that turns while a check of the value runs. */
  checkingValue: string;
  /** The name of the circle that turns while the save of an edit runs. */
  savingValue: string;
  /** Shown for a text that the column cannot read, for example `abc` in a date column. */
  unfitValue: string;
  fillHandle: string;
  formulaBar: string;
  /** Stands in the formula bar while no cell has the focus. */
  formulaBarHint: string;
  /** The cell in front of the formula bar. The row counts from 1. */
  cellName: (title: string, row: number) => string;
  /** Stands in front of the result of a formula that is not saved yet. */
  formulaResult: string;
  /** The list of functions and fields while a person types a formula. */
  formulaSuggestions: string;
  newComputedColumn: string;
  computedColumn: string;
  computedColumnTitle: string;
  computedColumnFormula: string;
  computedColumnType: string;
  computedColumnDescription: string;
  /** Shown in the editor of a column that a person cannot change. */
  computedColumnLocked: string;
  computedColumnTypes: Readonly<
    Record<"number" | "string" | "boolean" | "date" | "dateTime", string>
  >;
  numberStyle: string;
  numberStyles: Readonly<Record<"decimal" | "currency" | "percent", string>>;
  currencyCode: string;
  /** Shown under the field for the currency. */
  currencyCodeHint: string;
  minimumDecimals: string;
  maximumDecimals: string;
  /** Shown for a number of decimals that no format can have. */
  wrongDecimals: string;
  /** The switch for a separator between the thousands. */
  groupDigits: string;
  /** The button that shows the fields that a formula can use. */
  insertField: string;
  insertFunction: string;
  save: string;
  cancel: string;
}

export const EDITING_LABELS: EditingLabels = {
  editCell: (title) => `Edit ${title}`,
  emptyOption: "None",
  noOptions: "No options",
  openOptions: "Open",
  checkingValue: "Checking the value",
  savingValue: "Saving the change",
  unfitValue: "This text does not fit the column.",
  fillHandle: "Fill the cells next to the selection",
  formulaBar: "Formula",
  formulaBarHint: "Choose a cell",
  cellName: (title, row) => `${title}, row ${row}`,
  formulaResult: "Result:",
  formulaSuggestions: "Suggestions",
  newComputedColumn: "New computed column",
  computedColumn: "Edit computed column",
  computedColumnTitle: "Title",
  computedColumnFormula: "Formula",
  computedColumnType: "Type",
  computedColumnDescription: "Description",
  computedColumnLocked: "This column is locked.",
  computedColumnTypes: {
    number: "Number",
    string: "Text",
    boolean: "Yes or no",
    date: "Date",
    dateTime: "Date and time",
  },
  numberStyle: "Number style",
  numberStyles: {
    decimal: "Plain",
    currency: "Currency",
    percent: "Percent",
  },
  currencyCode: "Currency code",
  currencyCodeHint: "Three letters, for example EUR.",
  minimumDecimals: "Minimum decimals",
  maximumDecimals: "Maximum decimals",
  wrongDecimals: "Use 0 or more, and a maximum that is not below the minimum.",
  groupDigits: "Separate the thousands",
  insertField: "Insert field",
  insertFunction: "Insert function",
  save: "Save",
  cancel: "Cancel",
};
