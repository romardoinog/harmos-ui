/** The texts of the editors, the fill handle, the formulas and the computed columns. */
export interface EditingLabels {
  /** The name of the editor in a cell. */
  editCell: (title: string) => string;
  /**
   * The first choice in the editor of a `singleSelect` cell, which empties the cell. It does not show
   * if the column has an empty option of its own.
   */
  emptyOption: string;
  /** Shown if no option matches the typed text. */
  noOptions: string;
  /** Names the button that opens the list in the editor of a `multiSelect` cell. */
  openOptions: string;
  /** The name of the circle that turns while a check of the value runs. */
  checkingValue: string;
  /** The name of the circle that turns while the save of an edit runs. */
  savingValue: string;
  /** Shown for a text that the column cannot read, for example `abc` in a date column. */
  unfitValue: string;
  /**
   * Names the small square at the corner of the selected cells or the focused cell, for a screen
   * reader. A drag of it copies the values into the cells next to them.
   */
  fillHandle: string;
  /** Names the formula bar and its field for a screen reader. */
  formulaBar: string;
  /** Stands in the formula bar while no cell has the focus. */
  formulaBarHint: string;
  /** The cell in front of the formula bar. The row counts from 1. */
  cellName: (title: string, row: number) => string;
  /** Stands in front of the result of a formula that is not saved yet. */
  formulaResult: string;
  /** The list of functions and fields while a person types a formula. */
  formulaSuggestions: string;
  /** The heading of the computed column editor while a person adds a column. */
  newComputedColumn: string;
  /** The heading of the computed column editor while a person changes a column. */
  computedColumn: string;
  /** The label of the field for the title, in the computed column editor. */
  computedColumnTitle: string;
  /** The label of the field for the formula, in the computed column editor. */
  computedColumnFormula: string;
  /** The label of the list with `computedColumnTypes`, in the computed column editor. */
  computedColumnType: string;
  /**
   * The label of the field for the description, in the computed column editor. The description shows
   * in a tooltip on the column title.
   */
  computedColumnDescription: string;
  /** Shown in the editor of a column that a person cannot change. */
  computedColumnLocked: string;
  /** The kinds of results that a person can pick for a computed column. */
  computedColumnTypes: Readonly<
    Record<"number" | "string" | "boolean" | "date" | "dateTime", string>
  >;
  /** The label of the list with `numberStyles`. It shows for a computed column of numbers. */
  numberStyle: string;
  /** The ways to show the numbers of a computed column: plain, as money or as a percentage. */
  numberStyles: Readonly<Record<"decimal" | "currency" | "percent", string>>;
  /** The label of the field for the currency. It shows if the number style is `currency`. */
  currencyCode: string;
  /** Shown under the field for the currency. */
  currencyCodeHint: string;
  /** The label of the field for the smallest number of digits after the decimal separator. */
  minimumDecimals: string;
  /** The label of the field for the largest number of digits after the decimal separator. */
  maximumDecimals: string;
  /** Shown for a number of decimals that no format can have. */
  wrongDecimals: string;
  /** The switch for a separator between the thousands. */
  groupDigits: string;
  /** The button that shows the fields that a formula can use. */
  insertField: string;
  /** The button that shows the functions that a formula can use, for example `SUM`. */
  insertFunction: string;
  /** The button of the computed column editor that adds or changes the column. */
  save: string;
  /** The button of the computed column editor that closes it without a change. */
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
