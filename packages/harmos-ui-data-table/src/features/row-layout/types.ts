import { type ReactNode } from "react";

import { type DataTableApi } from "../../types/api";
import { type CellParams } from "../../types/column";
import { type CellClassName } from "../columns/types";
import { type RowId, type RowNode, type RowParams } from "../rows/types";

/** How much space the rows and the titles take. */
export type Density = "compact" | "standard" | "comfortable";

/** Rows that stay in view above and below the others. They are not part of `rows`. */
export interface PinnedRows<Row extends object = object> {
  /** The rows between the column titles and the other rows. Default: none. */
  top?: ReadonlyArray<Row>;
  /** The rows below the other rows. Default: none. */
  bottom?: ReadonlyArray<Row>;
}

/** The data of a row for a callback that returns its height. */
export interface RowHeightParams<Row extends object = object> {
  /** The id of the row. */
  id: RowId;
  /** The row of the app. The callback does not run for a row that the table makes. */
  row: Row;
  /** What the density multiplies a height with. */
  densityFactor: number;
}

/** The data of a row with its place on the page. */
export interface RowPlaceParams<Row extends object = object> {
  /** The id of the row. */
  id: RowId;
  /** The row of the app. The callback does not run for a row that the table makes. */
  row: Row;
  /** Counts from 0. */
  indexRelativeToCurrentPage: number;
  /** Whether the row is the first one of the page. */
  isFirstVisible: boolean;
  /** Whether the row is the last one of the page. */
  isLastVisible: boolean;
}

/** The new place of a row after a drag, a key press or a method. */
export interface RowOrderChange<Row extends object = object> {
  /** Null for a group that the table made. */
  row: Row | null;
  /** The index among the rows with the same parent, from 0. */
  oldIndex: number;
  /** The index among the rows of the new parent, from 0. */
  targetIndex: number;
  /** Null for the top level. */
  oldParent: RowId | null;
  /** Null for the top level. */
  newParent: RowId | null;
}

/** Where a row goes: next to another row, or into it as its child. */
export type DropPosition = "above" | "below" | "inside";

/** A move that the app can refuse. */
export interface RowReorderContext<Row extends object = object> {
  /** The row that moves. */
  sourceNode: RowNode;
  /** The row that it moves to. */
  targetNode: RowNode;
  /** Where the row goes: `above` or `below` the target, or `inside` it as its child. */
  dropPosition: DropPosition;
  /** Reads the table, for example `api.getRow(targetNode.id)`. */
  api: DataTableApi<Row>;
}

/** What a table shows while its rows load: a line at the top, grey rows, or a circle. */
export type LoadingVariant =
  "linear-progress" | "skeleton" | "circular-progress";

/** The one column of the list view. */
export interface ListViewColumn<Row extends object = object> {
  /** The unique name of the column. It needs no key in the row. */
  field: string;
  /** Where the content of the rows stands. Default `start`. */
  align?: "start" | "center" | "end";
  /** Classes for the cell of each row, or a function that returns them. */
  cellClassName?: CellClassName<Row>;
  /** Renders the whole row. */
  renderCell?(params: CellParams<Row>): ReactNode;
}

/** The props of a `DataTable` about the size, the place and the look of its rows. */
export interface RowLayoutProps<Row extends object = object> {
  /** In pixels, before the density. Default 44. It has no effect while the rows show as cards. */
  rowHeight?: number;
  /**
   * Returns a height in pixels, `auto` for the height of the content, or null for `rowHeight`. The
   * density does not change the number, so multiply it by `densityFactor` yourself. It does not run
   * for cards, pinned rows and the rows that the table makes.
   */
  getRowHeight?(params: RowHeightParams<Row>): number | "auto" | null;
  /** The height of an `auto` row before the table has measured it. Without it, `rowHeight`. */
  getEstimatedRowHeight?(params: RowHeightParams<Row>): number | null;
  /** Returns the space above and below a row, in pixels. Without it, the rows have no space. */
  getRowSpacing?(params: RowPlaceParams<Row>): {
    top?: number;
    bottom?: number;
  };
  /** Shows the space of `getRowSpacing` as free space or as a thick border. Default `margin`. */
  rowSpacingType?: "margin" | "border";
  /** The density, if the app keeps it. Change it in `onDensityChange`. Without it, `standard`. */
  density?: Density;
  /** Runs when a person or a method changes the density. */
  onDensityChange?(density: Density): void;
  /** Takes the density menu out of the toolbar. Default false. */
  disableDensitySelector?: boolean;
  /** Returns classes for a row. It does not run for a group or a total that the table makes. */
  getRowClassName?(params: RowPlaceParams<Row>): string;
  /** Returns classes for a cell. They come after the `cellClassName` of the column. */
  getCellClassName?(params: CellParams<Row>): string;
  /** Shows a line between the cells of a row. Default false. It has no effect on cards. */
  showCellVerticalBorder?: boolean;
  /**
   * Gives every second row of the page a faint fill. Default false. The fill of a hovered or a
   * selected row covers it. It has no effect on cards.
   */
  stripedRows?: boolean;
  /**
   * Joins neighbour cells of a column with the same value, on one page. Default false. It has no
   * effect on cards.
   */
  rowSpanning?: boolean;
  /**
   * Rows that stay in view at the top and at the bottom. They always take `rowHeight`. The sort, the
   * filter, the row selection and the editing leave them out. As cards, they scroll with the others.
   * Each one needs an id that no other row has, also not one in `rows`, because the table finds a
   * row by its id.
   */
  pinnedRows?: PinnedRows<Row>;
  /** Returns the content under a row, or null for none. It does not run for a pinned row. */
  getDetailPanelContent?(params: RowParams<Row>): ReactNode;
  /** In pixels, or `auto` for the height of the content. Default 500. */
  getDetailPanelHeight?(params: RowParams<Row>): number | "auto";
  /**
   * The rows with an open detail panel, if the app keeps them. Change them in
   * `onDetailPanelExpandedRowIdsChange`.
   */
  detailPanelExpandedRowIds?: ReadonlySet<RowId>;
  /** Runs when a person or a method opens or closes a detail panel. */
  onDetailPanelExpandedRowIdsChange?(ids: ReadonlySet<RowId>): void;
  /**
   * Adds a handle to drag a row to another place. Default false. Nobody can drag a row while the
   * table is sorted, while a cell is in edit mode, or while a pivot is active.
   */
  rowReordering?: boolean;
  /**
   * Runs after a row moved. With a `dataSource`, the table does not move the row: save the change and
   * load the rows again.
   */
  onRowOrderChange?(change: RowOrderChange<Row>): void;
  /**
   * Whether a person can move a row. The methods ignore it. `row` is null for a group that the table
   * made.
   */
  isRowReorderable?(params: { row: Row | null; rowNode: RowNode }): boolean;
  /** Returns false to refuse a move, also one of a method. */
  isValidRowReorder?(context: RowReorderContext<Row>): boolean;
  /**
   * Shows one column that holds the whole row, without titles. It needs `listViewColumn`. Default
   * false.
   */
  listView?: boolean;
  /** The column of the list view. It has no effect without `listView`. */
  listViewColumn?: ListViewColumn<Row>;
  /**
   * `auto` shows each row as a card if the table is narrower than 672 pixels, except in the list
   * view. Default `auto`.
   */
  layout?: "auto" | "table" | "cards";
  /** The height of the table. Without it, the table is as high as its rows. */
  height?: number | string;
  /** Renders every row and column of the page, also the ones out of view. Default false. */
  disableVirtualization?: boolean;
  /** How far outside of the view rows render, in pixels. Default 150. */
  rowBufferPx?: number;
  /** How far outside of the view columns render, in pixels. Default 150. */
  columnBufferPx?: number;
  /**
   * Renders only the columns in view also with `auto` heights. The height of a row then counts only
   * those columns, so it can change during a scroll to the side. Default false.
   */
  virtualizeColumnsWithAutoRowHeight?: boolean;
  /**
   * Runs once per number of rows when a person comes near the last row, and at once if the rows do
   * not fill the view. It counts only the open page, so a list without an end needs
   * `pagination={false}`.
   */
  onRowsScrollEnd?(params: { visibleRowsCount: number }): void;
  /** The distance to the end that calls `onRowsScrollEnd`, in pixels. Default 80. */
  scrollEndThreshold?: number;
  /** Runs with the size of the scroll area in pixels, when it appears and after each change. */
  onResize?(size: { width: number; height: number }): void;
  /** For a table that has rows already. Default `linear-progress`. */
  loadingVariant?: LoadingVariant;
  /** For a table that has no rows yet. Default `skeleton`. */
  loadingVariantWithoutRows?: LoadingVariant;
  /**
   * How many grey rows a table shows while it loads and has no rows yet. Set it to the number of rows
   * that usually arrive, so the page does not move. Default 10. The table never shows more grey rows
   * than its page has, or more than 50. With a `height`, they fill that height instead.
   */
  loadingRowCount?: number;
}

/** The rows and columns that are in the page now. The end is not part of the range. */
export interface RenderRange {
  /** The index of the first row on the page of the table, from 0. */
  firstRowIndex: number;
  /** The index after the last row, so the range is empty if it is the same as `firstRowIndex`. */
  lastRowIndex: number;
  /** Counts only the columns between the pinned ones. */
  firstColumnIndex: number;
  /** The index after the last column. It counts only the columns between the pinned ones. */
  lastColumnIndex: number;
}

/** The part of the state about the size and the place of the rows. */
export interface RowLayoutState {
  /** How much space the rows take. It does not follow the `density` prop. */
  density: Density;
  /** The rows whose detail panel is open. It does not follow the prop with the same name. */
  detailPanelExpandedRowIds: ReadonlySet<RowId>;
  /** The size of the scroll area. 0 before the first measurement, and in a test. */
  viewportWidth: number;
  /** The height of the scroll area in pixels. 0 before the first measurement, and in a test. */
  viewportHeight: number;
  /** How far the table is scrolled down, in pixels. */
  scrollTop: number;
  /** The distance from the start edge, so it is also positive in a right-to-left page. */
  scrollStart: number;
  /**
   * The part of the rows that the screen shows, in pixels from the first row and in steps. Null
   * with a `height`, because the rows then scroll inside of the table, and in a test.
   */
  screenWindow: { top: number; bottom: number } | null;
  /** The measured heights of `auto` rows and detail panels. */
  measuredRowHeights: ReadonlyMap<RowId, number>;
  /** The measured heights of the detail panels, in pixels by row id. */
  measuredPanelHeights: ReadonlyMap<RowId, number>;
  /** The row that a person drags now, and the place where it would go. */
  rowDrag: {
    id: RowId;
    targetId: RowId | null;
    dropPosition: DropPosition;
  } | null;
}

/** The rows part of `initialState`: the density, the open detail panels and the scroll position. */
export interface RowLayoutInitialState {
  /** How much space the rows take. Default `standard`. */
  density?: Density;
  /** `expandedRowIds` holds the rows whose detail panel is open. Default: none. */
  detailPanel?: { expandedRowIds?: ReadonlyArray<RowId> };
  /** In pixels. */
  scroll?: { top?: number; start?: number };
}

/** The methods about the size, the place and the order of the rows. */
export interface RowLayoutApi {
  /** Returns the density of the table. */
  getDensity(): Density;
  /** Changes the density, also with `disableDensitySelector`. */
  setDensity(density: Density): void;
  /** Forgets the measured heights and the results of `getRowHeight`. */
  resetRowHeights(): void;
  /** Returns the ids of the rows with an open detail panel. */
  getExpandedDetailPanels(): ReadonlySet<RowId>;
  /** Opens the detail panels of these rows and closes all others. */
  setExpandedDetailPanels(ids: ReadonlySet<RowId>): void;
  /** Opens the detail panel of a row, or closes it if it is open. */
  toggleDetailPanel(id: RowId): void;
  /**
   * Moves a row to an index among its siblings. An index after the last one means the end. It does
   * nothing while a pivot is active, or if `isValidRowReorder` refuses the move.
   */
  setRowIndex(id: RowId, targetIndex: number): void;
  /**
   * Moves a row next to another one or into it, and saves it with `processRowUpdate` if it gets
   * another parent. It does nothing if the table does not allow the move. If the save fails, it
   * calls `onProcessRowUpdateError`, and without that prop it rejects.
   */
  setRowPosition(
    sourceId: RowId,
    targetId: RowId,
    position: DropPosition,
  ): Promise<void>;
  /**
   * Scrolls until the cell is in view. Returns false if nothing moved. `rowIndex` counts in all shown
   * rows after the sort and the filter, over every page, and a row of another page does not come into
   * view. `columnIndex` counts in the shown columns.
   */
  scrollToIndexes(indexes: {
    rowIndex?: number;
    columnIndex?: number;
  }): boolean;
  /** Scrolls to a place in pixels. A direction without a value stays where it is. */
  scroll(position: { top?: number; start?: number }): void;
  /** Returns the distance from the top and from the start edge, in pixels. */
  getScrollPosition(): { top: number; start: number };
  /** Returns the rows and columns that the table renders now. */
  getRenderRange(): RenderRange;
}

/** The events about the size, the place and the order of the rows. */
export interface RowLayoutEvents {
  /** The density changed. */
  densityChange: Density;
  /** A row moved. */
  rowOrderChange: RowOrderChange;
  /** A person pressed the keys that move a row, and the row cannot move there. */
  rowMoveReject: { id: RowId };
  /** The last row of the page is near, or the rows do not fill the view. */
  rowsScrollEnd: { visibleRowsCount: number };
  /** The table renders other rows or columns. */
  renderRangeChange: RenderRange;
  /** The table scrolled, in pixels. A scroll of the page around it sends nothing. */
  scrollPositionChange: { top: number; start: number };
  /** The scroll area has another size, in pixels. */
  resize: { width: number; height: number };
}
