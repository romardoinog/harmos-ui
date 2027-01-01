import { type RowId } from "../rows/types";

/** The code that a cell shows if its formula failed. */
export type FormulaErrorCode =
  "#ERROR!" | "#NAME?" | "#VALUE!" | "#DIV/0!" | "#REF!" | "#CYCLE!";

/**
 * Names the built-in text in the `message` of a formula error, so an app can write that text in
 * another language. A reason whose text holds a value carries the value.
 *
 * @example
 * "There is no column price." // → { name: "noColumn", field: "price" }
 */
export type FormulaErrorReason =
  | { name: "noCell" }
  | { name: "rangeOutside" }
  | { name: "noColumnAt" }
  | { name: "noColumn"; field: string }
  | { name: "noRow"; id: RowId }
  | { name: "ownCell" }
  | { name: "readsItself" }
  | { name: "otherRow" }
  | { name: "lostReference" }
  | { name: "openQuote" }
  | { name: "manyColumns"; text: string }
  | { name: "unknownCharacter"; character: string }
  | { name: "incomplete" }
  // The position counts the characters from 1, with the `=` at the start.
  | { name: "mistakeAt"; position: number }
  | { name: "endsEarly" }
  | { name: "formattedNeedsCell" }
  | { name: "tooManyLevels" }
  | { name: "noEqualsSign" }
  | { name: "noFunction"; functionName: string }
  | { name: "wrongArgumentCount"; functionName: string }
  | { name: "noRangeArgument"; functionName: string }
  | { name: "rangeAsValue" }
  | { name: "notNumber"; value: string }
  | { name: "notBoolean"; value: string }
  | { name: "resultNotNumber" }
  // `type` is the `type` of the computed column.
  | { name: "resultNotType"; type: string }
  | { name: "divideByZero" }
  | { name: "noNumbers" }
  | { name: "zeroNegativePower" }
  | { name: "negativeCount" }
  | { name: "textTooLong"; max: number }
  | { name: "fieldShape" }
  | { name: "fieldTaken"; field: string }
  | { name: "fieldIsCell"; field: string };

/** The result of a formula that failed. */
export interface FormulaError {
  /** Tells an error from a value and from a `FormulaRange`. */
  kind: "error";
  /** The code that the cell shows, for example `#DIV/0!`. */
  code: FormulaErrorCode;
  /** The English text of the problem. The cell shows it in a tooltip through `formulaErrorText`. */
  message: string;
  /** Names the built-in text in `message`. An error of the app has none. */
  reason?: FormulaErrorReason;
}

/** One value that a formula can read or return. Null is an empty cell. */
export type FormulaScalar = string | number | boolean | Date | null;

/** The cells of a range, row by row. */
export interface FormulaRange {
  /** Tells a range from a value and from a `FormulaError`. */
  kind: "range";
  /** The values of the cells. An empty cell is null, and a cell whose formula failed is an error. */
  values: ReadonlyArray<FormulaScalar | FormulaError>;
}

/** What a function can receive. A range comes only with `acceptsRanges`, an error with `acceptsErrors`. */
export type FormulaArgument = FormulaScalar | FormulaError | FormulaRange;

/** Helps a function to read its arguments in the way of the built-in ones. */
export interface FormulaContext {
  /** Turns a value into a number, or returns an error if the text is no number. */
  toNumber: (value: FormulaScalar) => number | FormulaError;
  /** Turns a value into a text. */
  toText: (value: FormulaScalar) => string;
  /** Turns a value into true or false, or returns an error if that is not possible. */
  toBoolean: (value: FormulaScalar) => boolean | FormulaError;
  /** Whether a value counts as an empty cell. */
  isEmpty: (value: FormulaScalar) => boolean;
  /** The cell that holds the formula. */
  currentCell: { id: RowId; field: string };
}

/** One function of the formula language, for example `SUM`. */
export interface FormulaFunction {
  /**
   * Capital letters, digits and `_`, without a digit at the start. The table throws for another name
   * and for a name of the language, for example `REF`, `COLUMN`, `ROW` or `TRUE`.
   */
  functionName: string;
  /** The smallest number of arguments. A formula with fewer shows an error. */
  minArgs: number;
  /** Null for any number of arguments. */
  maxArgs: number | null;
  /** Returns the result. If it throws, the cell shows `#ERROR!`. */
  apply(
    args: ReadonlyArray<FormulaArgument>,
    context: FormulaContext,
  ): FormulaScalar | FormulaError;
  /**
   * Lets an argument be a range of cells. Without it, a range gives `#VALUE!`, and `apply` never gets
   * one. Default false.
   */
  acceptsRanges?: boolean;
  /**
   * Gives an error in an argument to `apply`. Without it, that error is the result of the formula,
   * and `apply` does not run. Default false.
   */
  acceptsErrors?: boolean;
  /** Shown while a person types, for example `ROUND(value, digits)`. */
  signature?: string;
  /** Says what the function does. The menu that inserts a function shows it. */
  description?: string;
}

/** The settings of a column about formulas. */
export interface FormulasColumn {
  /**
   * Makes a text that starts with `=` in this column a formula. Default false. It has no effect with
   * `disableFormulas`, with a `dataSource` or while a pivot is active.
   *
   * @example
   * "=price * quantity" // the cells of the same row, by field
   * '=REF(COLUMN("price"), ROW(7))' // the cell of the row with the id 7
   * '=SUM(COLUMN_VALUES("price"))' // the whole column
   */
  allowFormulas?: boolean;
}

/** The props of a `DataTable` about formulas. */
export interface FormulasProps {
  /** Shows a formula as a plain text, and does not compute it. Default false. */
  disableFormulas?: boolean;
  /** Replaces the built-in functions. Spread `FORMULA_FUNCTIONS` to keep them. */
  formulaFunctions?: ReadonlyArray<FormulaFunction>;
  /**
   * Shows column letters and row numbers, and lets a formula say `B2`. The table stores a typed `B2`
   * with its field and its row id. A `B2` in the rows of the app stays a position, so after a sort it
   * reads another cell. Default false.
   */
  formulaA1Notation?: boolean;
  /** Shows no list of functions and fields while a person types a formula. Default false. */
  disableFormulaAutocomplete?: boolean;
  /** Writes a reference into the open formula when a person clicks a cell. Default false. */
  formulaReferencePicking?: boolean;
  /**
   * Shows the formula of the focused cell above the table. Default false. The bar does not show with
   * `disableFormulas`, with a `dataSource` or while a pivot is active.
   */
  showFormulaBar?: boolean;
}

/**
 * Where the code that computes formulas is. It loads when a table first has a formula or a computed
 * column, because most tables have none: "idle" before that, "loading" on its way, "ready" when it
 * runs, and "failed" if it did not arrive.
 */
export type FormulaEngineStatus = "idle" | "loading" | "ready" | "failed";

/** The part of the state about formulas. */
export interface FormulasState {
  /** Until it is "ready", a formula stays a text and no computed column shows. */
  formulaEngine: FormulaEngineStatus;
}

/** The result of a formula cell. */
export interface FormulaResult {
  /** What the row stores, for example `=price * 2`. */
  source: string;
  /** What the formula returns, or a `FormulaError` if it failed. */
  value: FormulaScalar | FormulaError;
}

/** The methods about formulas. */
export interface FormulasApi {
  /** Returns null for a cell without a formula. */
  getFormulaResult(id: RowId, field: string): FormulaResult | null;
  /**
   * Turns the formula that a person typed in a cell into the one that the row stores. Without
   * `formulaA1Notation` both are the same.
   */
  toStoredFormula(source: string, cell: { id: RowId; field: string }): string;
  /** Turns a stored formula into the one that the editor and the formula bar show. */
  toShownFormula(source: string, cell: { id: RowId; field: string }): string;
  /** Moves the references of a formula that a paste or a fill copies to another cell. */
  shiftFormula(
    source: string,
    from: { id: RowId; field: string },
    to: { id: RowId; field: string },
  ): string;
}

/** The events about formulas. */
export interface FormulasEvents {
  /** The results of these cells changed. */
  formulaEvaluated: {
    changedCells: ReadonlyArray<{ id: RowId; field: string }>;
  };
}
