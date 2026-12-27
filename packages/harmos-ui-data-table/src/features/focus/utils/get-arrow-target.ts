import { type KeyboardEvent } from "react";

import { type Table } from "../../../core/table";
import getScrollArea from "../../../core/utils/get-scroll-area";
import getStickyHeight from "../../../core/utils/get-sticky-height";
import isForwardArrow from "../../../core/utils/is-forward-arrow";
import { type FocusTarget } from "../types";
import getFocusGrid, {
  type CellTarget,
  type FocusGrid,
  getCellAt,
} from "./get-focus-grid";
import {
  findTitle,
  getHeaderChain,
  getHeaderNeighbour,
  type HeaderTarget,
} from "./header-targets";
import isSameTarget from "./is-same-target";

type PressedKey = Pick<
  KeyboardEvent,
  "key" | "shiftKey" | "ctrlKey" | "metaKey"
>;

/** Returns 1 for the next column and -1 for the one before. The arrows follow what a person sees. */
function getColumnStep(table: Table, key: string): 1 | -1 {
  return isForwardArrow(table, key) ? 1 : -1;
}

/** Walks from a cell in one direction, over the places that the cell itself covers. */
function getNextCell(
  table: Table,
  grid: FocusGrid,
  from: CellTarget,
  step: { row: number; column: number },
): CellTarget | null {
  let row = grid.rowIds.indexOf(from.id);
  let column = grid.fields.indexOf(from.field);
  if (row === -1 || column === -1) return null;
  let next: CellTarget | null = null;
  do {
    row += step.row;
    column += step.column;
    next = getCellAt(table, grid, row, column);
  } while (next != null && isSameTarget(next, from));
  return next;
}

/** Returns the height of the place that shows rows, in pixels. */
function getViewHeight(table: Table): number {
  const { viewportHeight } = table.store.getState();
  const { viewport } = table.elements;
  if (viewport == null) return viewportHeight;
  // Without a `height`, the table is as high as all rows, and the page or a dialog shows a part.
  const { top, bottom } = getScrollArea(viewport);
  return Math.min(viewportHeight - getStickyHeight(table), bottom - top);
}

/**
 * Returns the cell that is one view further down or up, and always at least one row away. It goes
 * past the rows that the cell itself covers.
 */
function getPageTarget(
  table: Table,
  grid: FocusGrid,
  from: CellTarget,
  step: 1 | -1,
): FocusTarget | null {
  const { selectors } = table;
  const rowIds = selectors.pageRowIds();
  const { tops } = selectors.rowPositions();
  const viewHeight = getViewHeight(table);
  const start = rowIds.indexOf(from.id);
  if (start === -1) return null;
  const startTop = tops[start] ?? 0;
  let index = start + step;
  while (rowIds[index + step] !== undefined) {
    const distance = Math.abs((tops[index + step] ?? 0) - startTop);
    if (distance > viewHeight || viewHeight === 0) break;
    index += step;
  }
  // The grid also counts the rows that are pinned above the page.
  const pinnedCount = grid.rowIds.indexOf(from.id) - start;
  const column = grid.fields.indexOf(from.field);
  for (; rowIds[index] !== undefined; index += step) {
    const next = getCellAt(table, grid, pinnedCount + index, column);
    if (next != null && !isSameTarget(next, from)) return next;
  }
  return null;
}

function getEdgeTarget(
  table: Table,
  grid: FocusGrid,
  from: CellTarget,
  event: PressedKey,
): FocusTarget | null {
  const isEnd = event.key === "End";
  let row = grid.rowIds.indexOf(from.id);
  if (event.ctrlKey || event.metaKey) row = isEnd ? grid.rowIds.length - 1 : 0;
  return getCellAt(table, grid, row, isEnd ? grid.fields.length - 1 : 0);
}

/** Returns where a key moves the focus of a cell. Null if the key does not move it. */
export function getCellKeyTarget(
  table: Table,
  from: CellTarget,
  event: PressedKey,
): FocusTarget | null {
  const { key } = event;
  const grid = getFocusGrid(table);
  if (key === "Home" || key === "End") {
    return getEdgeTarget(table, grid, from, event);
  }
  if (event.ctrlKey || event.metaKey) return null;
  switch (key) {
    case "ArrowLeft":
    case "ArrowRight":
      return getNextCell(table, grid, from, {
        row: 0,
        column: getColumnStep(table, key),
      });
    case "ArrowDown":
      return getNextCell(table, grid, from, { row: 1, column: 0 });
    case "ArrowUp": {
      const above = getNextCell(table, grid, from, { row: -1, column: 0 });
      // With Shift a person selects cells, so the focus stays in the rows.
      if (above != null || event.shiftKey) return above;
      return getHeaderChain(table, from.field).at(-1) ?? null;
    }
    case "PageUp":
      return getPageTarget(table, grid, from, -1);
    case "PageDown":
      return getPageTarget(table, grid, from, 1);
    case " ":
      return event.shiftKey ? null : getPageTarget(table, grid, from, 1);
    default:
      return null;
  }
}

/** Returns where a key moves the focus of a title. Null if the key does not move it. */
export function getHeaderKeyTarget(
  table: Table,
  from: HeaderTarget,
  event: PressedKey,
): FocusTarget | null {
  const { key } = event;
  if (event.ctrlKey || event.metaKey) return null;
  const grid = getFocusGrid(table);
  if (key === "ArrowLeft" || key === "ArrowRight") {
    return getHeaderNeighbour(table, from, getColumnStep(table, key));
  }
  if (key === "Home" || key === "End") {
    if (from.kind === "columnGroup") return null;
    if (key === "Home") return findTitle(table, from.kind, 0, 1);
    return findTitle(table, from.kind, grid.fields.length - 1, -1);
  }
  if (key !== "ArrowUp" && key !== "ArrowDown") return null;
  const chain = getHeaderChain(table, from.field);
  const index = chain.findIndex((target) => isSameTarget(target, from));
  if (index === -1) return null;
  if (key === "ArrowUp") return chain[index - 1] ?? null;
  const column = grid.fields.indexOf(from.field);
  return chain[index + 1] ?? getCellAt(table, grid, 0, column);
}
