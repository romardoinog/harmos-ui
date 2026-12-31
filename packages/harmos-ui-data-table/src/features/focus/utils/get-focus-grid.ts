import { type Table } from "../../../core/table";
import addPinnedRowIds from "../../../core/utils/add-pinned-row-ids";
import isLeftOutOfCard from "../../../core/utils/is-left-out-of-card";
import showsCards from "../../../core/utils/shows-cards";
import { type RowId } from "../../rows/types";
import { type FocusTarget } from "../types";

export type CellTarget = Extract<FocusTarget, { kind: "cell" }>;

/** The rows and the columns that a person can walk through now. */
export interface FocusGrid {
  /** With the pinned rows at the top and at the bottom. */
  rowIds: ReadonlyArray<RowId>;
  fields: ReadonlyArray<string>;
}

/** Returns the rows and the columns that the keyboard reaches. */
export default function getFocusGrid(table: Table): FocusGrid {
  const { selectors, store } = table;
  const { listView, listViewColumn } = store.getProps();
  const isList = listView === true && listViewColumn != null;
  return {
    rowIds: addPinnedRowIds(table, selectors.pageRowIds()),
    fields: isList ? [listViewColumn.field] : selectors.columns().visibleFields,
  };
}

/** Reads everything that decides which cells and titles show, as the input of a selector. */
export function readGridInput(table: Table) {
  const { selectors, store } = table;
  const { headerFilters, listView, listViewColumn, pinnedRows } =
    store.getProps();
  return {
    headerFilters,
    listView,
    listField: listViewColumn?.field,
    pinnedRows,
    isCards: showsCards(table),
    columns: selectors.columns(),
    columnGroups: selectors.columnGroups(),
    rowIds: selectors.pageRowIds(),
    spans: selectors.spans(),
    // The card of a group leaves out its empty cells.
    rowTree: selectors.rowTree(),
    aggregation: selectors.aggregation(),
  };
}

/**
 * Returns the cell at a place, or the one that covers it. Null outside of the table. If a card
 * leaves the cell out, the shown cell before it counts as the one that covers it.
 */
export function getCellAt(
  table: Table,
  grid: FocusGrid,
  rowIndex: number,
  columnIndex: number,
): CellTarget | null {
  const id = grid.rowIds[rowIndex] ?? null;
  const field = grid.fields[columnIndex] ?? null;
  if (id == null || field == null) return null;
  if (isLeftOutOfCard(table, id, field)) {
    const isShown = (other: string) => !isLeftOutOfCard(table, id, other);
    const shownField =
      grid.fields.slice(0, columnIndex).findLast(isShown) ??
      grid.fields.find(isShown);
    return shownField == null ? null : { kind: "cell", id, field: shownField };
  }
  const origin = table.selectors.spans().getOrigin(id, field);
  return { kind: "cell", ...(origin ?? { id, field }) };
}
