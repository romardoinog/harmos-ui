import { type RowId, type RowParams } from "../rows/types";

/** With `exclude`, every row is selected except the ones in `ids`. */
export interface RowSelectionModel {
  /** With `include`, the rows in `ids` are selected. With `exclude`, all the others are. */
  type: "include" | "exclude";
  /** The selected rows, or with `exclude` the rows that are not selected. */
  ids: ReadonlySet<RowId>;
}

/**
 * Whether the selection of a group and of its rows follow each other. It has no effect without
 * groups or tree data, or with `disableMultipleRowSelection`.
 */
export interface RowSelectionPropagation {
  /** Selects a group as soon as all of its rows are selected. Default true. */
  parents?: boolean;
  /** Selects every row under a selected group. Default true. */
  descendants?: boolean;
}

/** One cell by its row and its column. */
export interface CellCoordinates {
  /** The id of the row. */
  id: RowId;
  /** The unique name of the column. */
  field: string;
}

/** The selected fields per row id. */
export type CellSelectionModel = ReadonlyMap<RowId, ReadonlySet<string>>;

/** What a paste does with more lines than the table has rows. */
export interface ClipboardPasteOptions<Row extends object = object> {
  /**
   * Returns new rows for the lines after the last row. Without it, the table ignores those lines. It
   * does not run while a row or several cells are selected, or if a next page exists. It also does not
   * run with a `dataSource`, pages of a server, tree data, groups or an active pivot.
   *
   * An undo takes the new rows out of the table, and a redo adds them again. Neither one calls
   * `processRowUpdate` for them, so an app that saved the rows must follow in `onUndo` and `onRedo`.
   */
  createRows?(params: {
    count: number;
    data: ReadonlyArray<ReadonlyArray<string>>;
  }): ReadonlyArray<Row> | Promise<ReadonlyArray<Row>>;
}

/** The settings of a column about the paste. */
export interface SelectionColumn<Row extends object = object> {
  /**
   * Turns a pasted text into a value, and `undefined` leaves the cell as it is. Without it, the
   * column type and `valueParser` read the text. It does not run for a formula. The text comes
   * without the apostrophe that a copy puts before a text such as `=1+1`.
   */
  pastedValueParser?(value: string, row: Row): unknown;
}

/** The props of a `DataTable` about the selection, the copy and the paste. */
export interface SelectionProps<Row extends object = object> {
  /** Lets a person select rows. Default true. */
  rowSelection?: boolean;
  /** Adds a checkbox to each row. Default false. It needs `rowSelection`. */
  checkboxSelection?: boolean;
  /** The checkbox in the title selects only the rows of the page. Default false. */
  checkboxSelectionVisibleOnly?: boolean;
  /** Allows only one selected row at a time. Default false. */
  disableMultipleRowSelection?: boolean;
  /** Stops a click on a row from selecting it. The checkbox still works. Default false. */
  disableRowSelectionOnClick?: boolean;
  /** Makes "select all" list every id, and never use `exclude`. Default false. */
  disableRowSelectionExcludeModel?: boolean;
  /**
   * Whether a row can be selected. Without it, every row can. The table does not ask for a group
   * that it made itself.
   */
  isRowSelectable?(params: RowParams<Row>): boolean;
  /** The selected rows, if the app keeps them. Change them in `onRowSelectionModelChange`. */
  rowSelectionModel?: RowSelectionModel;
  /** Runs when a person, a method or a change of the rows changes the selected rows. */
  onRowSelectionModelChange?(model: RowSelectionModel): void;
  /** Whether a group and its rows select each other. Default: in both directions. */
  rowSelectionPropagation?: RowSelectionPropagation;
  /**
   * Keeps an id in the selection after its row is gone. Without it, a row that a filter hides also
   * leaves the selection. Default false.
   */
  keepNonExistentRowsSelected?: boolean;
  /** Takes the number of selected rows out of the footer. Default false. */
  hideFooterSelectedRowCount?: boolean;
  /**
   * Lets a person select cells. A click then selects the cell and not its row, which its checkbox
   * still selects. Default false.
   */
  cellSelection?: boolean;
  /** The selected cells, if the app keeps them. Change them in `onCellSelectionModelChange`. */
  cellSelectionModel?: CellSelectionModel;
  /** Runs when a person or a method changes the selected cells. */
  onCellSelectionModelChange?(model: CellSelectionModel): void;
  /**
   * Shows a handle to fill the neighbour cells with the selected values. Default false. It needs
   * `cellSelection`.
   */
  cellSelectionFillHandle?: boolean;
  /**
   * Runs with the copied text after a copy. In a copy of several cells or of rows, a text that a
   * spreadsheet could run as a formula has an apostrophe in front, for example `'=1+1`. In every
   * copy, a cell with the text `'=1+1` gives `''=1+1`, because a paste takes one apostrophe away.
   */
  onClipboardCopy?(text: string): void;
  /** Between two copied cells. Default: a tab. */
  clipboardCopyCellDelimiter?: string;
  /** Turns off the paste with Ctrl+V. The method `pasteText` still works. Default false. */
  disableClipboardPaste?: boolean;
  /**
   * Splits a pasted text into lines of cells. Without it, the table splits at the line ends and at
   * the delimiter, and keeps a text in quotes together. After the split, the table takes away the
   * apostrophe that a copy puts before a text such as `=1+1`.
   */
  splitClipboardPastedText?(
    text: string,
    delimiter: string,
  ): ReadonlyArray<ReadonlyArray<string>>;
  /** Runs before a paste. The paste stops if the function throws or its promise rejects. */
  onBeforeClipboardPasteStart?(params: {
    data: ReadonlyArray<ReadonlyArray<string>>;
  }): void | Promise<void>;
  /** Runs when a paste starts, after `onBeforeClipboardPasteStart` allowed it. */
  onClipboardPasteStart?(params: {
    data: ReadonlyArray<ReadonlyArray<string>>;
  }): void;
  /** Runs after a paste has saved its rows. */
  onClipboardPasteEnd?(params: ClipboardPasteEnd<Row>): void;
  /** What a paste does with more lines than the table has rows. */
  clipboardPasteOptions?: ClipboardPasteOptions<Row>;
}

/** The rows before and after a paste, by id. A row that the app refused is in none of them. */
export interface ClipboardPasteEnd<Row extends object = object> {
  oldRows: ReadonlyMap<RowId, Row>;
  newRows: ReadonlyMap<RowId, Row>;
  createdRows: ReadonlyMap<RowId, Row>;
}

/** The part of the state about the selection. */
export interface SelectionState {
  /** The selected rows. It does not follow the `rowSelectionModel` prop. */
  rowSelectionModel: RowSelectionModel;
  /** The selected fields per row id. It does not follow the `cellSelectionModel` prop. */
  cellSelectionModel: CellSelectionModel;
  /** The cells that a fill would change while a person drags the handle. */
  fillPreview: CellSelectionModel | null;
}

/** The selection part of `initialState`. */
export interface SelectionInitialState {
  /** `ids` is an array here, because JSON cannot store a `Set`. */
  rowSelection?: {
    model?: { type: "include" | "exclude"; ids: ReadonlyArray<RowId> };
  };
}

/** The methods about the selection, the copy and the paste. */
export interface SelectionApi<Row extends object = object> {
  /** Returns the selected rows as a model. */
  getRowSelectionModel(): RowSelectionModel;
  /**
   * Replaces the selected rows, without the ones that `isRowSelectable` refuses. With
   * `disableMultipleRowSelection`, only the first one stays, and an `exclude` model selects none.
   */
  setRowSelectionModel(model: RowSelectionModel): void;
  /** Whether a row is selected. */
  isRowSelected(id: RowId): boolean;
  /** Whether a row can be selected. A pinned row and a row of totals cannot. */
  isRowSelectable(id: RowId): boolean;
  /**
   * Selects a row, or deselects it if `isSelected` is false. `resetSelection` deselects the others
   * first, and its default is false. It does nothing for a row that `isRowSelectable` refuses.
   */
  selectRow(id: RowId, isSelected?: boolean, resetSelection?: boolean): void;
  /** Works like `selectRow` for several rows, and leaves out the ones that nobody can select. */
  selectRows(
    ids: ReadonlyArray<RowId>,
    isSelected?: boolean,
    resetSelection?: boolean,
  ): void;
  /**
   * Works like `selectRows` for every row from one to the other. It does nothing if a filter or a
   * closed group hides one of the two.
   */
  selectRowRange(
    range: { startId: RowId; endId: RowId },
    isSelected?: boolean,
    resetSelection?: boolean,
  ): void;
  /** Returns the selected rows of the app by id, in the order of the sort. */
  getSelectedRows(): ReadonlyMap<RowId, Row>;
  /** Adds the parents and the rows of the selected groups to a model. */
  getPropagatedRowSelectionModel(model: RowSelectionModel): RowSelectionModel;
  /** Returns the selected fields per row id. */
  getCellSelectionModel(): CellSelectionModel;
  /** Replaces the selected cells. */
  setCellSelectionModel(model: CellSelectionModel): void;
  /** Whether a cell is selected. */
  isCellSelected(id: RowId, field: string): boolean;
  /** Returns the selected cells as a list. */
  getSelectedCellsAsArray(): ReadonlyArray<CellCoordinates>;
  /**
   * Selects every cell between two corners. `keepOtherSelected` keeps the cells that are selected
   * now, and its default is false. It does nothing if a corner is not on the page.
   */
  selectCellRange(
    start: CellCoordinates,
    end: CellCoordinates,
    keepOtherSelected?: boolean,
  ): void;
  /**
   * Copies what Ctrl+C copies: several selected cells of the page, else the selected rows, else one
   * cell. Call it from a click, because a browser refuses the clipboard at other times.
   */
  copySelection(): Promise<void>;
  /**
   * Pastes a text as Ctrl+V does, into the selected cells or rows, or from the one cell on. It
   * resolves after the rows are saved, and also works with `disableClipboardPaste`. A paste from one
   * cell on ends at the last row of the page: it leaves out the other lines if a next page exists.
   */
  pasteText(text: string): Promise<void>;
}

/** The events about the selection, the copy and the paste. */
export interface SelectionEvents<Row extends object = object> {
  /** Other rows are selected. */
  rowSelectionChange: RowSelectionModel;
  /** Other cells are selected. */
  cellSelectionChange: CellSelectionModel;
  /** The table copied this text. */
  clipboardCopy: string;
  /** A paste or a fill starts. */
  clipboardPasteStart: { data: ReadonlyArray<ReadonlyArray<string>> };
  /** A paste or a fill has ended, also after an error. */
  clipboardPasteEnd: ClipboardPasteEnd<Row>;
}
