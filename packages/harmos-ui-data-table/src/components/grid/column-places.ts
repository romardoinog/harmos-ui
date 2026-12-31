import { type CSSProperties } from "react";

import createSelector from "../../core/create-selector";
import { type ColumnLookup, type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import showsCards from "../../core/utils/shows-cards";
import {
  type CellSpan,
  type PinnedSide,
  type SpanLookup,
} from "../../features/columns/types";
import { type RowId } from "../../features/rows/types";

/** Where one cell or one title stands in its row. The widths and distances are in pixels. */
export interface ColumnPlace {
  field: string;
  /** The index among the shown columns, from 0. `aria-colindex` is one more. */
  index: number;
  /** The columns before this one that the row leaves out. Draw it as a `ColumnGap`. */
  gap: number;
  width: number;
  /** Null for a column that scrolls with the table. */
  side: PinnedSide | null;
  /** The distance of a pinned column from its edge. */
  inset: number;
  colSpan: number;
  rowSpan: number;
}

const NO_FIELDS: ReadonlyArray<string> = [];
const ONE_CELL: CellSpan = { columns: 1, rows: 1 };

/** Places cells at the given columns, and keeps the space of the ones between them. */
function getPlaces(
  { visibleFields, byField, offsets, rowNumberWidth, totalWidth }: ColumnLookup,
  indexes: ReadonlyArray<number>,
  getSpan: (field: string) => CellSpan | null,
): ReadonlyArray<ColumnPlace> {
  const places: Array<ColumnPlace> = [];
  // `RowNumberPlace` fills the space before the first column, so it is no gap.
  let end = rowNumberWidth;
  for (const index of indexes) {
    const field = visibleFields[index];
    if (field === undefined) continue;
    const { columns, rows } = getSpan(field) ?? ONE_CELL;
    const offset = offsets.get(field) ?? 0;
    let width = 0;
    for (let i = index; i < index + columns; i++) {
      width += byField.get(visibleFields[i] ?? "")?.computedWidth ?? 0;
    }
    const side = byField.get(field)?.pinnedSide ?? null;
    places.push({
      field,
      index,
      gap: Math.max(0, offset - end),
      width,
      side,
      inset: side === "end" ? totalWidth - offset - width : offset,
      colSpan: columns,
      rowSpan: rows,
    });
    end = offset + width;
  }
  return places;
}

/** Lists the fields that stay in the page although they are out of view: the ones in edit mode. */
const selectEditedFields = createSelector(
  (table: Table) => ({ editRows: table.store.getState().editRows }),
  ({ editRows }) => {
    const fields = new Set<string>();
    for (const id in editRows) {
      for (const field in editRows[id]) fields.add(field);
    }
    return fields.size === 0 ? NO_FIELDS : [...fields];
  },
);

/** Returns the focused field if the range leaves it out, so a move inside of the view is no change. */
function getFocusedFieldOutside(table: Table): string | null {
  const field = table.store.getState().focused?.field ?? null;
  if (field == null) return null;
  const { byField, offsets } = table.selectors.columns();
  const { scrollStart, viewportWidth } = table.store.getState();
  if (byField.get(field)?.pinnedSide != null || viewportWidth === 0)
    return null;
  const start = offsets.get(field) ?? 0;
  const end = start + (byField.get(field)?.computedWidth ?? 0);
  const isInView = end > scrollStart && start < scrollStart + viewportWidth;
  return isInView ? null : field;
}

const selectColumnPlaces = createSelector(
  (table: Table) => {
    const { firstColumnIndex, lastColumnIndex } = table.selectors.renderRange();
    return {
      columns: table.selectors.columns(),
      firstColumnIndex,
      lastColumnIndex,
      isWhole: showsCards(table),
      editedFields: selectEditedFields(table),
      focusedField: getFocusedFieldOutside(table),
    };
  },
  ({ columns, isWhole, editedFields, focusedField, ...range }) => {
    const indexes: Array<number> = [];
    let middleIndex = 0;
    for (let i = 0, len = columns.visibleFields.length; i < len; i++) {
      const field = columns.visibleFields[i] ?? "";
      let isShown = isWhole || columns.byField.get(field)?.pinnedSide != null;
      if (!isShown) {
        // The range counts only the columns between the pinned ones.
        const { firstColumnIndex, lastColumnIndex } = range;
        isShown =
          (middleIndex >= firstColumnIndex && middleIndex < lastColumnIndex) ||
          field === focusedField ||
          editedFields.includes(field);
        middleIndex++;
      }
      if (isShown) indexes.push(i);
    }
    return getPlaces(columns, indexes, () => null);
  },
);

/** Returns the columns to draw in each row and in the titles. A scroll changes it at a column. */
export function useColumnPlaces(): ReadonlyArray<ColumnPlace> {
  return useTableValue(selectColumnPlaces);
}

/** Returns the cells of one row: without the covered ones, and with the size of each span. */
export function getCellPlaces(
  table: Table,
  id: RowId,
  places: ReadonlyArray<ColumnPlace>,
  spans: SpanLookup,
): ReadonlyArray<ColumnPlace> {
  const columns = table.selectors.columns();
  const indexes = new Set<number>();
  let hasSpan = false;
  for (const { field, index } of places) {
    const origin = spans.getOrigin(id, field);
    if (origin == null) {
      indexes.add(index);
      if (spans.getSpan(id, field) != null) hasSpan = true;
      continue;
    }
    hasSpan = true;
    // The cell that covers this one can start in a column that is out of view.
    if (origin.id === id) {
      indexes.add(columns.visibleFields.indexOf(origin.field));
    }
  }
  if (!hasSpan) return places;
  return getPlaces(columns, [...indexes], (field) => spans.getSpan(id, field));
}

/** Returns the width of the covered cells after the last cell of a row. Draw it as a `ColumnGap`. */
export function getEndGap(
  table: Table,
  places: ReadonlyArray<ColumnPlace>,
  cellPlaces: ReadonlyArray<ColumnPlace>,
): number {
  const { offsets, rowNumberWidth } = table.selectors.columns();
  function getEnd(list: ReadonlyArray<ColumnPlace>) {
    const last = list.at(-1);
    if (last === undefined) return rowNumberWidth;
    return (offsets.get(last.field) ?? 0) + last.width;
  }
  return Math.max(0, getEnd(places) - getEnd(cellPlaces));
}

/** Returns the style of a cell or a title at its place: its width, and its edge if it is pinned. */
export function getPlaceStyle({
  width,
  side,
  inset,
}: Pick<ColumnPlace, "width" | "side" | "inset">): CSSProperties {
  if (side === "start") return { width, insetInlineStart: inset };
  if (side === "end") return { width, insetInlineEnd: inset };
  return { width };
}
