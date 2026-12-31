import { REORDER_FIELD } from "../../core/fields";
import { type Table } from "../../core/table";
import getScrollArea from "../../core/utils/get-scroll-area";
import showsCards from "../../core/utils/shows-cards";
import { type DropPosition } from "../../features/row-layout/types";
import getRowMove from "../../features/row-layout/utils/get-row-move";
import { type RowId } from "../../features/rows/types";
import { selectHeadSizes } from "../grid/head-sizes";

/** A place on the screen, in pixels. */
interface Point {
  x: number;
  y: number;
}

/** A row and the side of it where a dragged row can go. */
export interface RowDrop {
  targetId: RowId;
  position: DropPosition;
}

/** One drag of a row, from its start to the drop. */
interface RowDrag {
  /** False until the first call of `moveTo`. */
  isActive: () => boolean;
  moveTo: (point: Point) => void;
  /** Ends the drag. Returns the place under the pointer, or null if the row cannot go there. */
  end: () => RowDrop | null;
}

/** How near to an edge the pointer scrolls the rows, in pixels. */
const SCROLL_ZONE = 40;

/** The pixels per frame. */
const SCROLL_STEP = 10;

/** The part of a row in a tree that means "above" or "below". The middle means "inside". */
const EDGE_PART = 0.3;

/** Lists the sides of a row, the one under the pointer first. `ratio` is 0 at the top of the row. */
function listPositions(
  ratio: number,
  isNested: boolean,
): ReadonlyArray<DropPosition> {
  const nearest = ratio < 0.5 ? "above" : "below";
  if (!isNested) return [nearest];
  const isMiddle = ratio > EDGE_PART && ratio < 1 - EDGE_PART;
  return isMiddle ? ["inside", nearest] : [nearest, "inside"];
}

/** Returns where the row goes if the pointer lifts now. Null outside of the table. */
function findDrop(table: Table, id: RowId, { x, y }: Point): RowDrop | null {
  const { elements, selectors } = table;
  if (elements.root == null || elements.rows == null) return null;
  const root = elements.root.getBoundingClientRect();
  if (x < root.left || x > root.right) return null;
  if (y < root.top || y > root.bottom) return null;

  const { tops, heights } = selectors.rowPositions();
  // The rows can stand partly above the view, so their own element is the start of the count.
  const top = y - elements.rows.getBoundingClientRect().top;
  const index = Math.max(
    0,
    tops.findLastIndex((rowTop) => rowTop <= top),
  );
  const targetId = selectors.pageRowIds()[index];
  if (targetId === undefined || targetId === id) return null;
  const ratio = (top - (tops[index] ?? 0)) / (heights[index] ?? 1);
  for (const position of listPositions(ratio, selectors.rowTree().isNested)) {
    if (getRowMove(table, id, targetId, position) != null) {
      return { targetId, position };
    }
  }
  return null;
}

/** Scrolls the rows, or what scrolls around them, while the pointer is near an edge of the view. */
function scrollAtEdge(table: Table, y: number): boolean {
  const { viewport } = table.elements;
  if (viewport == null) return false;
  const area = getScrollArea(viewport);
  const { top, bottom } = viewport.getBoundingClientRect();
  const isOwnScroll = viewport.scrollHeight > viewport.clientHeight;
  const hasStickyHead = isOwnScroll && !showsCards(table);
  const headHeight = hasStickyHead ? selectHeadSizes(table).totalHeight : 0;
  const start = Math.max(area.top, top + headHeight);
  const end = Math.min(area.bottom, bottom);
  let step = 0;
  if (y < start + SCROLL_ZONE) step = -SCROLL_STEP;
  else if (y > end - SCROLL_ZONE) step = SCROLL_STEP;
  if (step === 0) return false;
  if (isOwnScroll) {
    viewport.scrollBy({ top: step });
    return true;
  }
  // Without a `height` the page or a dialog scrolls, but only as far as the table reaches.
  if (step < 0 ? top >= area.top : bottom <= area.bottom) return false;
  return area.scrollBy(step);
}

/** Creates the drag of one row. It keeps the place of the drop in `rowDrag` for the drop mark. */
export default function createRowDrag(table: Table, id: RowId): RowDrag {
  const { api, store } = table;
  let point: Point | null = null;
  let frame = 0;

  function showDrop(place: Point) {
    const drop = findDrop(table, id, place);
    const targetId = drop?.targetId ?? null;
    const dropPosition = drop?.position ?? "above";
    const last = store.getState().rowDrag;
    if (
      last != null &&
      last.targetId === targetId &&
      last.dropPosition === dropPosition
    ) {
      return;
    }
    store.setState({ rowDrag: { id, targetId, dropPosition } });
  }

  function scroll() {
    if (point == null) return;
    if (scrollAtEdge(table, point.y)) showDrop(point);
    frame = requestAnimationFrame(scroll);
  }

  return {
    isActive: () => point != null,
    moveTo(place) {
      if (point == null) {
        // The focused row stays in the page, also when it scrolls out of view.
        api.setCellFocus(id, REORDER_FIELD);
        frame = requestAnimationFrame(scroll);
      }
      point = place;
      showDrop(place);
    },
    end() {
      cancelAnimationFrame(frame);
      point = null;
      const drag = store.getState().rowDrag;
      store.setState({ rowDrag: null });
      if (drag?.targetId == null) return null;
      return { targetId: drag.targetId, position: drag.dropPosition };
    },
  };
}
