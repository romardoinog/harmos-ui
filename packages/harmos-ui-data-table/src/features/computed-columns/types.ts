import { type DataTableColumn } from "../../types/column";
import {
  type FormulaErrorCode,
  type FormulaErrorReason,
} from "../formulas/types";

/** A column that a formula fills. It reads only cells of its own row. */
export interface ComputedColumn {
  /** The unique name of the column. If a column of the app has it, the computed column does not show. */
  field: string;
  /** The title. */
  headerName: string;
  /** With the leading `=`, for example `=price * quantity`. */
  formula: string;
  /** The kind of the results. It decides the sort, the filter operators and the shown text. */
  type: "number" | "string" | "boolean" | "date" | "dateTime";
  /** How a `number` column shows its results, as for `Intl.NumberFormat`. */
  numberFormat?: Intl.NumberFormatOptions;
  /** Shown in a tooltip on the title. */
  description?: string;
  /** False stops a person from changing the column. Default true. */
  editable?: boolean;
}

/** Every computed column of a table. */
export type ComputedColumnsModel = ReadonlyArray<ComputedColumn>;

/** One reason why a definition cannot become a column. */
export interface ComputedColumnIssue {
  /** `field` says that the field is empty or taken. The others are errors of the formula. */
  code: FormulaErrorCode | "field";
  /** The problem as an English sentence. The table shows it through the text `formulaErrorText`. */
  message: string;
  /** Names the built-in text in `message`, for an app that writes it in another language. */
  reason?: FormulaErrorReason;
}

/** The props of a `DataTable` about computed columns. */
export interface ComputedColumnsProps<Row extends object = object> {
  /**
   * The computed columns, if the app keeps them. Change them in `onComputedColumnsChange`. They have
   * no effect with a `dataSource` or while a pivot is active.
   */
  computedColumns?: ComputedColumnsModel;
  /** Runs when a person or a method adds, changes or removes a computed column. */
  onComputedColumnsChange?(model: ComputedColumnsModel): void;
  /**
   * Changes to the column that the table makes, for example its width. `field`, `type`, `editable`
   * and `valueGetter` cannot change.
   */
  computedColDef?:
    | Partial<DataTableColumn<Row>>
    | ((definition: ComputedColumn) => Partial<DataTableColumn<Row>>);
  /** Hides the computed columns and the buttons that add and change them. Default false. */
  disableComputedColumns?: boolean;
}

/** The part of the state about computed columns. */
export interface ComputedColumnsState {
  /** The computed columns. It does not follow the `computedColumns` prop. */
  computedColumns: ComputedColumnsModel;
  /** The open editor. The field is null for a new column. */
  computedColumnEditor: {
    field: string | null;
    columnIndex: number | null;
  } | null;
}

/** The computed columns part of `initialState`. */
export interface ComputedColumnsInitialState {
  /** `model` holds the computed columns. Default: none. */
  computedColumns?: { model?: ComputedColumnsModel };
}

/** The methods about computed columns. With `undoable`, a person can take the change back. */
export interface ComputedColumnsApi {
  /** Returns the definitions of the computed columns. */
  getComputedColumns(): ComputedColumnsModel;
  /** Replaces all computed columns. `undoable` is false by default. */
  setComputedColumns(
    model: ComputedColumnsModel,
    options?: { undoable?: boolean },
  ): void;
  /**
   * Adds a column. It does nothing if another column has the field. `columnIndex` counts in all
   * columns, also the hidden ones. Without it, the column goes to the end.
   */
  addComputedColumn(
    definition: ComputedColumn,
    options?: { columnIndex?: number; undoable?: boolean },
  ): void;
  /** Changes a part of a definition. It does nothing if no computed column has the field. */
  updateComputedColumn(
    field: string,
    changes: Partial<Omit<ComputedColumn, "field">>,
    options?: { undoable?: boolean },
  ): void;
  /** Removes a computed column. It does nothing if no computed column has the field. */
  removeComputedColumn(field: string, options?: { undoable?: boolean }): void;
  /**
   * Checks the field and the formula of a definition. It adds no column. It returns a promise,
   * because the code that reads a formula loads at the first use.
   */
  validateComputedColumn(definition: ComputedColumn): Promise<{
    isValid: boolean;
    issues: ReadonlyArray<ComputedColumnIssue>;
  }>;
  /**
   * Opens the editor of a computed column. Without a field, the editor makes a new column at
   * `columnIndex`, or at the end.
   */
  showComputedColumnEditor(field?: string, columnIndex?: number): void;
  /** Closes the editor without a change. */
  hideComputedColumnEditor(): void;
}

/** The events about computed columns. */
export interface ComputedColumnsEvents {
  /** A person or a method added, changed or removed a computed column. */
  computedColumnsChange: ComputedColumnsModel;
}
