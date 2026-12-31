import { type ReactNode } from "react";

import { type OwnRowCellParams } from "../../types/cell-params";
import { type ColumnState } from "../../types/column";
import { type RowId, type RowReplacement } from "../rows/types";

/** Whether a cell or a row shows its value or an editor. */
export type CellMode = "view" | "edit";

/** What started an edit. `api` stands for a method. */
export type EditStartReason =
  | "cellDoubleClick"
  | "enterKeyDown"
  | "deleteKeyDown"
  | "printableKeyDown"
  | "api";

/** What ended an edit. `api` stands for a method. */
export type EditStopReason =
  | "cellFocusOut"
  | "rowFocusOut"
  | "enterKeyDown"
  | "escapeKeyDown"
  | "tabKeyDown"
  | "shiftTabKeyDown"
  | "api";

/** The mode of a cell or a row, with what to do when the mode changes. */
export interface EditMode {
  /** `edit` shows the editor, and `view` shows the value. */
  mode: CellMode;
  /** Throws the draft away when the mode goes back to `view`. */
  ignoreModifications?: boolean;
  /** The cell that takes the focus when a row starts to edit. */
  fieldToFocus?: string;
}

/** The mode per row id and field, for `editMode="cell"`. A cell that is not here shows its value. */
export type CellModesModel = Readonly<
  Record<RowId, Readonly<Record<string, EditMode>>>
>;

/** The mode per row id, for `editMode="row"`. A row that is not here shows its values. */
export type RowModesModel = Readonly<Record<RowId, EditMode>>;

/** The draft of one cell. */
export interface EditCellProps {
  /** The value that a person entered, after `valueParser`. */
  value: unknown;
  /**
   * A truthy value stops the save. A built-in editor shows the text. An editor of `renderEditCell`
   * must show it itself.
   */
  error?: string | boolean | null;
  /** Whether a check of the value still runs. */
  isProcessingProps?: boolean;
}

/** The data of a cell in edit mode, for `renderEditCell`. */
export interface EditCellParams<Row extends object = object>
  extends OwnRowCellParams<Row>,
    Omit<EditCellProps, "value"> {}

/** One choice of a select column. */
export type ValueOption =
  string | number | Readonly<{ value: unknown; label: string }>;

/** The settings of a column about editing. */
export interface EditingColumn<Row extends object = object> {
  /**
   * Whether a person can edit the cells. Default false. It has no effect in an `actions` column, in a
   * pinned row, or in a row that the table makes.
   */
  editable?: boolean;
  /** Replaces the editor. Give each new value to `api.setEditCellValue`, and show `error` yourself. */
  renderEditCell?(params: EditCellParams<Row>): ReactNode;
  /** Turns what a person typed into a value. It does not run for a formula. */
  valueParser?(value: unknown, row: Row, column: ColumnState<Row>): unknown;
  /** Returns the row with the new value. Without it, `row[field]` takes the value. */
  valueSetter?(value: unknown, row: Row, column: ColumnState<Row>): Row;
  /**
   * Checks a value. An `error` in the result, or a rejection, stops the save. A changed `value` in
   * the result does not count: only `valueParser` changes the value. `otherFieldsProps` is empty
   * without `editMode="row"`. It also runs for a paste and a fill, which leave out each cell with an
   * error. It does not run for the rows of `createRows`.
   */
  preProcessEditCellProps?(params: {
    id: RowId;
    row: Row;
    props: EditCellProps;
    hasChanged: boolean;
    otherFieldsProps: Readonly<Record<string, EditCellProps>>;
  }): EditCellProps | Promise<EditCellProps>;
  /** The choices of a `singleSelect` or `multiSelect` column. `row` is null outside of a row. */
  valueOptions?:
    | ReadonlyArray<ValueOption>
    | ((params: {
        id: RowId | null;
        row: Row | null;
        field: string;
      }) => ReadonlyArray<ValueOption>);
  /**
   * Stands between the values of a `multiSelect` cell in its text, a copy and an export. A paste
   * splits the text at it. Default: a comma.
   */
  separator?: string;
}

/** The props of a `DataTable` about editing. */
export interface EditingProps<Row extends object = object> {
  /** Whether a person edits one cell or a whole row at a time. Default `cell`. */
  editMode?: "cell" | "row";
  /** Decides for each cell if a person can edit it. It runs only for a column with `editable`. */
  isCellEditable?(params: OwnRowCellParams<Row>): boolean;
  /**
   * The cells in edit mode, if the app keeps them. Change them in `onCellModesModelChange`. It has no
   * effect with `editMode="row"`.
   */
  cellModesModel?: CellModesModel;
  /** Runs when a cell starts or ends its edit. */
  onCellModesModelChange?(model: CellModesModel): void;
  /**
   * The rows in edit mode, if the app keeps them. Change them in `onRowModesModelChange`. It has no
   * effect without `editMode="row"`.
   */
  rowModesModel?: RowModesModel;
  /** Runs when a row starts or ends its edit. */
  onRowModesModelChange?(model: RowModesModel): void;
  /**
   * Runs before a cell starts to edit. Set `event.defaultTablePrevented` to true to stop it. The
   * event is null for a method.
   */
  onCellEditStart?(
    params: OwnRowCellParams<Row> & { reason: EditStartReason },
    event: { defaultTablePrevented?: boolean } | null,
  ): void;
  /**
   * Runs before a cell ends its edit. Set `event.defaultTablePrevented` to true to keep the editor
   * open. The event is null for a method.
   */
  onCellEditStop?(
    params: OwnRowCellParams<Row> & { reason: EditStopReason },
    event: { defaultTablePrevented?: boolean } | null,
  ): void;
  /** The same as `onCellEditStart`, for `editMode="row"`. */
  onRowEditStart?(
    params: { id: RowId; row: Row; reason: EditStartReason },
    event: { defaultTablePrevented?: boolean } | null,
  ): void;
  /** The same as `onCellEditStop`, for `editMode="row"`. */
  onRowEditStop?(
    params: { id: RowId; row: Row; reason: EditStopReason },
    event: { defaultTablePrevented?: boolean } | null,
  ): void;
  /**
   * Saves a row. The table shows the returned row. A rejection keeps the cell in edit mode. It
   * does not run if no value changed, or if the `dataSource` has an `updateRow`.
   */
  processRowUpdate?(
    newRow: Row,
    oldRow: Row,
    params: { rowId: RowId },
  ): Row | RowReplacement<Row> | Promise<Row | RowReplacement<Row>>;
  /** Runs if `processRowUpdate` fails. Without it, the table writes the error to the console. */
  onProcessRowUpdateError?(error: unknown): void;
}

/** The part of the state about editing. */
export interface EditingState {
  /** The mode per row id and field, for `editMode="cell"`. It does not follow the prop. */
  cellModesModel: CellModesModel;
  /** The mode per row id, for `editMode="row"`. It does not follow the prop. */
  rowModesModel: RowModesModel;
  /** The drafts by row and field. */
  editRows: Readonly<Record<RowId, Readonly<Record<string, EditCellProps>>>>;
}

/** The methods about editing. */
export interface EditingApi<Row extends object = object> {
  /** Returns `edit` if the cell shows an editor, also as a part of a row in edit mode. */
  getCellMode(id: RowId, field: string): CellMode;
  /** Returns the mode of a row. It is always `view` without `editMode="row"`. */
  getRowMode(id: RowId): CellMode;
  /** Whether `editable` of the column and `isCellEditable` allow an edit. */
  isCellEditable(id: RowId, field: string): boolean;
  /**
   * Opens the editor of a cell. It does nothing if the cell cannot be edited, and throws with
   * `editMode="row"`.
   */
  startCellEditMode(params: {
    id: RowId;
    field: string;
    /** Replaces the value of the cell, for example with the typed key. */
    initialValue?: unknown;
  }): void;
  /**
   * Saves the cell and closes its editor. With `ignoreModifications`, it closes the editor without a
   * save. It throws with `editMode="row"`.
   */
  stopCellEditMode(params: {
    id: RowId;
    field: string;
    ignoreModifications?: boolean;
  }): void;
  /** Opens the editors of a row. It throws without `editMode="row"`. */
  startRowEditMode(params: { id: RowId; fieldToFocus?: string }): void;
  /**
   * Saves the row and closes its editors. With `ignoreModifications`, it closes them without a save.
   * It throws without `editMode="row"`.
   */
  stopRowEditMode(params: { id: RowId; ignoreModifications?: boolean }): void;
  /**
   * Changes the draft of a cell in edit mode. It resolves with false if the value is not valid, if
   * the cell is not in edit mode, or while the save of the edit runs. `debounceMs` waits before the
   * change, and is 0 by default.
   */
  setEditCellValue(params: {
    id: RowId;
    field: string;
    value: unknown;
    debounceMs?: number;
  }): Promise<boolean>;
  /** Returns the row with its drafts in place, or null if the id is unknown. */
  getRowWithUpdatedValues(id: RowId): Row | null;
  /**
   * Runs `valueSetter` for each value, then `processRowUpdate`, and stores the result. The paste,
   * the fill, the undo and the formula bar save through it. It rejects if the save fails. If no
   * value changes, it saves nothing, and `newRow` is `oldRow`. The same is true if the row leaves
   * the table during the save, or if the app replaces it with a row that has another value in an
   * edited field, because the values then belong to a row that is gone.
   */
  saveCellValues(
    id: RowId,
    values: Readonly<Record<string, unknown>>,
  ): Promise<{ oldRow: Row; newRow: Row }>;
}

/** The events about editing. */
export interface EditingEvents<Row extends object = object> {
  /** A cell is about to start its edit. A handler can prevent it. */
  cellEditStart: OwnRowCellParams<Row> & { reason: EditStartReason };
  /** A cell is about to end its edit. A handler can prevent it. */
  cellEditStop: OwnRowCellParams<Row> & { reason: EditStopReason };
  /** A row is about to start its edit. A handler can prevent it. */
  rowEditStart: { id: RowId; row: Row; reason: EditStartReason };
  /** A row is about to end its edit. A handler can prevent it. */
  rowEditStop: { id: RowId; row: Row; reason: EditStopReason };
  /** An edit is saved. The undo history and the formula bar listen to it. */
  rowUpdateSaved: {
    id: RowId;
    oldRow: Row;
    newRow: Row;
    /**
     * The fields whose value the edit changed, also through a `valueSetter`. A field that only the
     * answer of `processRowUpdate` or of the server changed is not in the list. Neither is a column
     * that reads the changed value with its `valueGetter`, unless the edit wrote to that column.
     */
    editedFields: ReadonlyArray<string>;
  };
}
