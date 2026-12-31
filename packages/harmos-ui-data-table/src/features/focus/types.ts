import {
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
} from "react";

import { type TableDomEvent } from "../../core/create-events";
import { type CellParams } from "../../types/column";
import { type RowClickParams, type RowId } from "../rows/types";

/**
 * The one part of the table that the Tab key reaches. The arrow keys move it. A group title is
 * named by its level and by the first field under it.
 */
export type FocusTarget =
  | { kind: "cell"; id: RowId; field: string }
  | { kind: "header"; field: string }
  | { kind: "headerFilter"; field: string }
  | { kind: "columnGroup"; level: number; field: string };

/**
 * Which parts the Tab key walks through, instead of leaving the table: no part, the cells, the
 * titles, or both.
 */
export type TabNavigation = "none" | "content" | "header" | "all";

/**
 * The props of a `DataTable` about clicks, keys and the focus. Each callback runs before the table
 * reacts. Set `event.defaultTablePrevented` to true to stop what the table does.
 */
export interface FocusProps<Row extends object = object> {
  /** What the Tab key walks through. With `none`, it leaves the table. Default `none`. */
  tabNavigation?: TabNavigation;
  /** Runs when a person clicks a cell. Set `event.defaultTablePrevented` to stop the table. */
  onCellClick?(
    params: CellParams<Row>,
    event: MouseEvent & TableDomEvent,
  ): void;
  /** Runs when a person double-clicks a cell. The table then opens the editor, unless you stop it. */
  onCellDoubleClick?(
    params: CellParams<Row>,
    event: MouseEvent & TableDomEvent,
  ): void;
  /** Runs for each key press in a cell, also in its editor. */
  onCellKeyDown?(
    params: CellParams<Row>,
    event: KeyboardEvent & TableDomEvent,
  ): void;
  /** Does not run for a click on a button, a link or a field in the row. */
  onRowClick?(
    params: RowClickParams<Row>,
    event: MouseEvent & TableDomEvent,
  ): void;
  /** Does not run for a double-click on a button, a link or a field in the row. */
  onRowDoubleClick?(
    params: RowClickParams<Row>,
    event: MouseEvent & TableDomEvent,
  ): void;
}

/** The part of the state about the focus. */
export interface FocusState {
  /** Null until a person enters the table. The first cell then takes the Tab key. */
  focused: FocusTarget | null;
  /** Whether the focus is inside of the table now. */
  hasFocus: boolean;
}

/** The methods about the focus and the elements of the page. */
export interface FocusApi {
  /**
   * Scrolls to a cell and gives it the focus. It does nothing if the row is not on the open page, or
   * if the column is hidden. If another cell covers this one, the other cell gets the focus.
   */
  setCellFocus(id: RowId, field: string): void;
  /**
   * Scrolls to a column title and gives it the focus. It does nothing if the title does not show, for
   * example in the list view.
   */
  setColumnHeaderFocus(field: string): void;
  /** Returns the element of a cell, or null if the table does not render the cell now. */
  getCellElement(id: RowId, field: string): HTMLElement | null;
  /** Returns the element of a row, or null if the table does not render the row now. */
  getRowElement(id: RowId): HTMLElement | null;
  /** Returns the element of a column title, or null if the table does not render it now. */
  getColumnHeaderElement(field: string): HTMLElement | null;
}

/** A table event with the browser event that caused it. */
export interface CellEvent<DomEvent, Row extends object = object> {
  params: CellParams<Row>;
  event: DomEvent & TableDomEvent;
}

/** An event of a column title with the browser event that caused it. */
export interface HeaderEvent<DomEvent> {
  field: string;
  event: DomEvent & TableDomEvent;
}

/** The events about clicks, keys and the focus. */
export interface FocusEvents<Row extends object = object> {
  /** A person clicks a cell. */
  cellClick: CellEvent<MouseEvent, Row>;
  /** A person double-clicks a cell. */
  cellDoubleClick: CellEvent<MouseEvent, Row>;
  /** A person presses a key in a cell, also in its editor. */
  cellKeyDown: CellEvent<KeyboardEvent, Row>;
  /** A person presses a mouse button, a finger or a pen on a cell. */
  cellPointerDown: CellEvent<PointerEvent, Row>;
  /** The pointer moves onto a cell. */
  cellPointerEnter: CellEvent<PointerEvent, Row>;
  /** The focus leaves a part of a cell in edit mode. A cell that is not in edit mode sends nothing. */
  cellBlur: CellEvent<FocusEvent, Row>;
  /** A person clicks a row, also a button in it. */
  rowClick: {
    params: RowClickParams<Row>;
    event: MouseEvent & TableDomEvent;
  };
  /** A person double-clicks a row, also a button in it. */
  rowDoubleClick: {
    params: RowClickParams<Row>;
    event: MouseEvent & TableDomEvent;
  };
  /** A person clicks a column title. */
  headerClick: HeaderEvent<MouseEvent>;
  /** A person double-clicks a column title. */
  headerDoubleClick: HeaderEvent<MouseEvent>;
  /** A person presses a key on a column title or a group title. A group gives its first field. */
  headerKeyDown: HeaderEvent<KeyboardEvent>;
  /** A person presses a key in a header filter. */
  headerFilterKeyDown: HeaderEvent<KeyboardEvent>;
  /** Another part of the table now has the Tab key. Null if no part has it. */
  focusChange: FocusTarget | null;
}
