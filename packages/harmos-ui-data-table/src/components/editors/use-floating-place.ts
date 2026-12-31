import { type CSSProperties } from "react";

import { type Table } from "../../core/table";
import { useTableValue } from "../../core/table-context";
import { type CellCoordinates } from "../../features/selection/types";
import { selectHeadSizes } from "../grid/head-sizes";
import { selectRowCounts } from "../grid/row-counts";

/** The largest width of an open field, in pixels. */
const FIELD_WIDTH = 320;

/** The height that an open field usually needs, in pixels. */
const FIELD_HEIGHT = 180;

/** The space from one edge of a cell to the end of the view, in pixels. */
interface Room {
  forward: number;
  back: number;
}

/** Returns the space for the width of a field: to the end of the row, and to its start. */
function getColumnRoom({ selectors, store }: Table, field: string): Room {
  const { byField, offsets, totalWidth } = selectors.columns();
  const { scrollStart, viewportWidth } = store.getState();
  if (viewportWidth === 0) return { forward: FIELD_WIDTH, back: 0 };
  const { computedWidth = 0, pinnedSide = null } = byField.get(field) ?? {};
  // A pinned column stands at its edge of the view and does not scroll.
  let viewStart = scrollStart;
  if (pinnedSide === "start") viewStart = 0;
  if (pinnedSide === "end") viewStart = Math.max(0, totalWidth - viewportWidth);
  const start = (offsets.get(field) ?? 0) - viewStart;
  return { forward: viewportWidth - start, back: start + computedWidth };
}

/** Whether a field that grows down would leave the view, while there is more space above. */
function growsUp(table: Table, { id }: CellCoordinates): boolean {
  const { selectors, store } = table;
  const { scrollTop, viewportHeight } = store.getState();
  const { topIds, bottomIds } = selectRowCounts(table);
  const index = selectors.pageRowIds().indexOf(id);
  if (index === -1) return bottomIds.includes(id);
  if (viewportHeight === 0) return false;
  const { tops, heights } = selectors.rowPositions();
  const top = (tops[index] ?? 0) - scrollTop;
  const height = heights[index] ?? 0;
  // The titles and the pinned rows cover a part of the view. A pinned row is as high as this one.
  const pinnedHeight = (topIds.length + bottomIds.length) * height;
  const { totalHeight: headHeight } = selectHeadSizes(table);
  const below = viewportHeight - headHeight - pinnedHeight - top;
  return below < FIELD_HEIGHT && top + height > below;
}

/** Returns the classes and the style that put an open field over its cell, inside of the view. */
export default function useFloatingPlace(cell: CellCoordinates): {
  className: string;
  style: CSSProperties;
} {
  const forward = useTableValue(
    (table) => getColumnRoom(table, cell.field).forward,
  );
  const back = useTableValue((table) => getColumnRoom(table, cell.field).back);
  const isUp = useTableValue((table) => growsUp(table, cell));
  const isBack = forward < FIELD_WIDTH && back > forward;
  const maxWidth = Math.min(FIELD_WIDTH, isBack ? back : forward);
  return {
    className: `absolute min-h-full min-w-full ${isUp ? "bottom-0" : "top-0"} ${isBack ? "end-0" : "start-0"}`,
    style: { maxWidth },
  };
}
