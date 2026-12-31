import { type ReactNode } from "react";

import { type DataTableApi } from "../../types/api";
import { type CellParams, type ColumnState } from "../../types/column";
import { type RowId } from "../rows/types";

/** Where a text stands in its cell. `start` is the left side in a left-to-right page. */
export type ColumnAlign = "start" | "center" | "end";

/** The edge where a column stays in view. `start` is the left side in a left-to-right page. */
export type PinnedSide = "start" | "end";

/** The fields that are hidden have `false`. A field that is not here is visible. */
export type ColumnVisibilityModel = Readonly<Record<string, boolean>>;

/** The pinned fields per edge, in the order that they show. */
export interface PinnedColumnsModel {
  /** The columns at the start edge, which is the left side in a left-to-right page. */
  start?: ReadonlyArray<string>;
  /** The columns at the end edge, which is the right side in a left-to-right page. */
  end?: ReadonlyArray<string>;
}

/** One title above several columns. A child is a column or another group. */
export interface ColumnGroup {
  /** The unique name of the group. */
  groupId: string;
  /** Without it, the title is the `groupId`. */
  headerName?: string;
  /** Shown in a tooltip on the title. */
  description?: string;
  /** Classes for the cell of the title. */
  headerClassName?: string;
  /** The columns and the groups under the title. */
  children: ReadonlyArray<ColumnGroup | { field: string }>;
  /**
   * Lets a person move a column out of the group, and another column between the ones of the group.
   * Default false.
   */
  freeReordering?: boolean;
  /** Replaces the text of the title. */
  renderHeaderGroup?(params: {
    groupId: string;
    headerName: string;
    fields: ReadonlyArray<string>;
  }): ReactNode;
}

/** How `autosizeColumns` measures. */
export interface AutosizeOptions {
  /** The fields to size. Without it, every visible column. */
  columns?: ReadonlyArray<string>;
  /** Makes the column at least as wide as its title. Default true. */
  includeHeaders?: boolean;
  /** Makes the column at least as wide as its header filter. Default false. */
  includeHeaderFilters?: boolean;
  /** Lets a cell that is much longer than the others count. Default false. */
  includeOutliers?: boolean;
  /**
   * How far a cell may be from the middle half of the widths. Default 1.5. It has no effect with
   * `includeOutliers`.
   */
  outliersFactor?: number;
  /** Widens the columns until they fill the table. Default false. */
  expand?: boolean;
}

/** The data of a column title for a callback. */
export interface ColumnHeaderParams<Row extends object = object> {
  /** The unique name of the column. */
  field: string;
  /** The column with its defaults and its width. */
  colDef: ColumnState<Row>;
  /** Reads and changes the table, for example `api.sortColumn(field, "asc")`. */
  api: DataTableApi<Row>;
}

/** The new place of a column. Both indexes count in all columns, also the hidden ones. */
export interface ColumnOrderChange {
  /** The unique name of the column that moved. */
  field: string;
  /** The index before the move, from 0. */
  oldIndex: number;
  /** The index after the move, from 0. */
  targetIndex: number;
}

/** The settings of a column about its place, width, title and spans. */
export interface ColumnsColumn<Row extends object = object> {
  /**
   * The unique name of the column and, without a `valueGetter`, the key of its value in the row.
   * Other text compiles too, because a computed column, a `valueGetter` column and a column that
   * the table adds have no key.
   */
  field: Extract<keyof Row, string> | (string & {});
  /** The title. Without it, the title is the field. */
  headerName?: string;
  /** Shown in a tooltip on the title. */
  description?: string;
  /**
   * The width in pixels. Without `width` and `flex`, the column shares the free space and is at
   * least 100 pixels wide.
   */
  width?: number;
  /** The smallest width in pixels. Default 50. */
  minWidth?: number;
  /** The largest width in pixels. Without it, there is no limit. */
  maxWidth?: number;
  /**
   * The share of the free space. It wins over `width`. A width that a person or `setColumnWidth`
   * sets wins over both.
   */
  flex?: number;
  /** Where the content of the cells stands. Default `end` for a `number` column, else `start`. */
  align?: ColumnAlign;
  /** Where the title stands. Default: the same as `align`. */
  headerAlign?: ColumnAlign;
  /** Whether a person can change the width. Default true. */
  resizable?: boolean;
  /** Whether a person can hide the column. The methods still can. Default true. */
  hideable?: boolean;
  /** Whether a person can pin the column. The methods still can. Default true. */
  pinnable?: boolean;
  /** Stops a person from moving the column. `setColumnIndex` still moves it. Default false. */
  disableReorder?: boolean;
  /** Takes the menu button of the column away. `showColumnMenu` still opens the menu. Default false. */
  disableColumnMenu?: boolean;
  /** Classes for the title, or a function that returns them. */
  headerClassName?: string | ((params: ColumnHeaderParams<Row>) => string);
  /** Replaces the text of the title. */
  renderHeader?(params: ColumnHeaderParams<Row>): ReactNode;
  /**
   * The number of columns that a cell covers. Default 1. A cell never goes past the edge of the
   * pinned columns. It has no effect while the rows show as cards.
   */
  colSpan?:
    | number
    | ((
        value: unknown,
        row: Row,
        column: ColumnState<Row>,
        api: DataTableApi<Row>,
      ) => number | null);
  /**
   * The value that decides if `rowSpanning` joins two rows. Null never joins. Default: the value of
   * the cell. It has no effect without `rowSpanning`.
   */
  rowSpanValueGetter?(
    value: unknown,
    row: Row,
    column: ColumnState<Row>,
    api: DataTableApi<Row>,
  ): unknown;
}

/** The props of a `DataTable` about its columns. */
export interface ColumnsProps<Row extends object = object> {
  /** The hidden columns, if the app keeps them. Change it in `onColumnVisibilityModelChange`. */
  columnVisibilityModel?: ColumnVisibilityModel;
  /** Runs when a person or a method hides or shows a column. */
  onColumnVisibilityModelChange?(model: ColumnVisibilityModel): void;
  /** The pinned columns, if the app keeps them. Change it in `onPinnedColumnsChange`. */
  pinnedColumns?: PinnedColumnsModel;
  /** Runs when a person or a method pins or unpins a column. */
  onPinnedColumnsChange?(model: PinnedColumnsModel): void;
  /**
   * Takes the pin actions out of the column menu. `pinnedColumns` and the methods still pin a
   * column. Default false.
   */
  disableColumnPinning?: boolean;
  /** Stops a person from changing a width. `setColumnWidth` still changes it. Default false. */
  disableColumnResize?: boolean;
  /** Runs with each new width while a person drags the edge of a column, and for each key press. */
  onColumnResize?(change: { field: string; width: number }): void;
  /** Runs once after the width changed. */
  onColumnWidthChange?(change: { field: string; width: number }): void;
  /**
   * Takes the menu item "Autosize column" and the double-click on the edge of a title away.
   * `autosizeColumns` and `autosizeOnMount` still work. Default false.
   */
  disableAutosize?: boolean;
  /**
   * Fits the columns to their content once, as soon as the first rows show as a table and not as
   * cards. Default false.
   */
  autosizeOnMount?: boolean;
  /**
   * How a double-click on the edge of a title, the menu item "Autosize column" and
   * `autosizeOnMount` measure. A call of `autosizeColumns` has its own options.
   */
  autosizeOptions?: AutosizeOptions;
  /** Stops a person from moving columns. `setColumnIndex` still moves them. Default false. */
  disableColumnReorder?: boolean;
  /** Runs after a column moved. */
  onColumnOrderChange?(change: ColumnOrderChange): void;
  /**
   * Moves the column also if a person drops it outside of the table. By default, such a drop leaves
   * the column at its old place. Default false.
   */
  keepColumnPositionIfDraggedOutside?: boolean;
  /** The titles above several columns. An active pivot shows its own ones instead. */
  columnGroupingModel?: ReadonlyArray<ColumnGroup>;
  /** In pixels, before the density. Default: `columnHeaderHeight`. */
  columnGroupHeaderHeight?: number;
  /** In pixels, before the density. Default 44. */
  columnHeaderHeight?: number;
  /** Takes the menu button of every column away. `showColumnMenu` still opens the menu. Default false. */
  disableColumnMenu?: boolean;
  /** Takes the columns panel and its buttons away. Default false. */
  disableColumnSelector?: boolean;
  /** Runs when a person clicks a column title. */
  onColumnHeaderClick?(params: ColumnHeaderParams<Row>): void;
  /** Runs when a person double-clicks a column title. */
  onColumnHeaderDoubleClick?(params: ColumnHeaderParams<Row>): void;
  /** Shows a line between the column titles. Default false. */
  showColumnVerticalBorder?: boolean;
}

/** The part of the state about columns. */
export interface ColumnsState {
  /**
   * The hidden columns, which have `false`. It does not follow the `columnVisibilityModel` prop.
   */
  columnVisibilityModel: ColumnVisibilityModel;
  /** The fields in the order that a person or the app gave them. */
  columnOrder: ReadonlyArray<string>;
  /** The widths that a person or the app set, by field. They win over `flex`. */
  columnWidths: ReadonlyMap<string, number>;
  /** The pinned fields per edge. It does not follow the `pinnedColumns` prop. */
  pinnedColumns: PinnedColumnsModel;
  /** The field whose menu is open. */
  openColumnMenu: string | null;
  /** The column that a person drags now, and the place where it would go. */
  columnDrag: { field: string; targetIndex: number } | null;
}

/** The columns part of `initialState`. */
export interface ColumnsInitialState {
  /**
   * Which columns show, their order and their widths. In `columnVisibilityModel`, a hidden field has
   * `false`. Default: every column, in the order of `columns`.
   */
  columns?: {
    columnVisibilityModel?: ColumnVisibilityModel;
    /** The fields in order. A column that is not in the list comes after the others. */
    orderedFields?: ReadonlyArray<string>;
    /** The widths in pixels, by field. */
    widths?: Readonly<Record<string, number>>;
  };
  /** The fields that stay in view at the start and the end edge. Default: none. */
  pinnedColumns?: PinnedColumnsModel;
}

/** The methods about columns. */
export interface ColumnsApi<Row extends object = object> {
  /** Returns a column with its defaults and its width, or null if the field is unknown. */
  getColumn(field: string): ColumnState<Row> | null;
  /** Every column in order, also the hidden ones and the ones that the table adds. */
  getAllColumns(): ReadonlyArray<ColumnState<Row>>;
  /** The shown columns in order: pinned at the start, the middle, pinned at the end. */
  getVisibleColumns(): ReadonlyArray<ColumnState<Row>>;
  /**
   * Returns -1 if the column is not there. It counts in the shown columns, and with
   * `useVisibleColumns: false` in all of them.
   */
  getColumnIndex(field: string, useVisibleColumns?: boolean): number;
  /**
   * Counts in all columns, also the hidden ones, and with `useVisibleColumns: true` only in the
   * shown ones. `onColumnOrderChange` always gets the index in all columns.
   */
  setColumnIndex(
    field: string,
    targetIndex: number,
    useVisibleColumns?: boolean,
  ): void;
  /**
   * Sets the width in pixels, between `minWidth` and `maxWidth`. The column then no longer shares
   * the free space.
   */
  setColumnWidth(field: string, width: number): void;
  /** Shows or hides a column, also one with `hideable: false`. */
  setColumnVisibility(field: string, isVisible: boolean): void;
  /** Replaces the whole model, so each column that is not in it shows. */
  setColumnVisibilityModel(model: ColumnVisibilityModel): void;
  /**
   * Fits columns to their content, and resolves after the widths are set. It measures only the rows
   * and columns that the table renders now, so a column out of view keeps its width.
   */
  autosizeColumns(options?: AutosizeOptions): Promise<void>;
  /** Pins a column behind the ones that are already pinned at that edge. */
  pinColumn(field: string, side: PinnedSide): void;
  /** Lets a pinned column scroll with the table again. It does nothing if the column is not pinned. */
  unpinColumn(field: string): void;
  /** Returns the edge of a pinned column, or null if the column is not pinned. */
  isColumnPinned(field: string): PinnedSide | null;
  /** Returns the pinned fields per edge. */
  getPinnedColumns(): PinnedColumnsModel;
  /** Replaces the pinned columns of both edges. */
  setPinnedColumns(model: PinnedColumnsModel): void;
  /** The ids of the groups above a column, the outer one first. */
  getColumnGroupPath(field: string): ReadonlyArray<string>;
  /** Opens the menu of a column, also with `disableColumnMenu`. */
  showColumnMenu(field: string): void;
  /** Closes the open column menu. */
  hideColumnMenu(): void;
}

/** The events about columns. */
export interface ColumnsEvents {
  /** The app gave a new `columns` array. */
  columnsChange: { fields: ReadonlyArray<string> };
  /** A column was hidden or shown. */
  columnVisibilityModelChange: ColumnVisibilityModel;
  /** A column moved. */
  columnOrderChange: ColumnOrderChange;
  /** A person pressed the keys that move a column, and the column cannot move there. */
  columnMoveReject: { field: string };
  /** A person drags the edge of a column or presses the keys for it. It comes with each new width. */
  columnResize: { field: string; width: number };
  /** A width changed. After a drag, the event comes once. */
  columnWidthChange: { field: string; width: number };
}

/** The columns and rows that one cell covers. */
export interface CellSpan {
  columns: number;
  rows: number;
}

/** Says for each cell if it covers others, or if another one covers it. */
export interface SpanLookup {
  /** Null for a cell that covers only itself. */
  getSpan(id: RowId, field: string): CellSpan | null;
  /** The cell that covers this one. Null if the cell shows itself. */
  getOrigin(id: RowId, field: string): { id: RowId; field: string } | null;
}

/** Turns the callback form and the text form of a class into a text. */
export type CellClassName<Row extends object = object> =
  string | ((params: CellParams<Row>) => string);
