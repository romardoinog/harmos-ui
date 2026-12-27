import { type Table } from "../../core/table";
import showsCards from "../../core/utils/shows-cards";

/** A place on the screen, in pixels. */
export interface Point {
  x: number;
  y: number;
}

/** One drag of a column, from its start to the drop. */
interface ColumnDrag {
  /** False until the first call of `moveTo`. */
  isActive: () => boolean;
  moveTo: (point: Point) => void;
  end: (isDropped: boolean) => void;
}

/** How near to an edge the pointer scrolls the table, in pixels. */
const SCROLL_ZONE = 32;

/** The pixels per frame. */
const SCROLL_STEP = 10;

/** Returns how far a value lies outside of a range. 0 inside of it. */
function getDistance(value: number, start: number, end: number): number {
  return Math.max(start - value, 0, value - end);
}

/** Returns the allowed index whose title is nearest to the pointer. */
function findTarget(
  table: Table,
  targets: ReadonlyArray<number>,
  { x, y }: Point,
): number | null {
  const { orderedFields } = table.selectors.columns();
  const isCards = showsCards(table);
  let nearest: number | null = null;
  let shortest = Number.POSITIVE_INFINITY;
  for (const index of targets) {
    const field = orderedFields[index] ?? "";
    const title = table.api.getColumnHeaderElement(field);
    if (title == null) continue;
    const { left, right, top, bottom } = title.getBoundingClientRect();
    let distance = getDistance(x, left, right);
    // Only the titles above the cards stand in several lines.
    if (isCards) distance += getDistance(y, top, bottom);
    if (distance < shortest) {
      shortest = distance;
      nearest = index;
    }
  }
  return nearest;
}

function isOutside({ elements }: Table, { x, y }: Point): boolean {
  if (elements.root == null) return false;
  const { left, right, top, bottom } = elements.root.getBoundingClientRect();
  return getDistance(x, left, right) + getDistance(y, top, bottom) > 0;
}

/** Returns the pixels to scroll in this frame. The pinned columns count to the edges. */
function getScrollStep({ elements, selectors }: Table, x: number): number {
  if (elements.viewport == null) return 0;
  const { visibleFields, byField, rowNumberWidth } = selectors.columns();
  const pinned = { start: rowNumberWidth, end: 0 };
  for (const field of visibleFields) {
    const column = byField.get(field);
    if (column?.pinnedSide == null) continue;
    pinned[column.pinnedSide] += column.computedWidth;
  }
  const isRtl = getComputedStyle(elements.viewport).direction === "rtl";
  const { left, right } = elements.viewport.getBoundingClientRect();
  const leftEdge = left + (isRtl ? pinned.end : pinned.start);
  const rightEdge = right - (isRtl ? pinned.start : pinned.end);
  if (x < leftEdge + SCROLL_ZONE) return -SCROLL_STEP;
  return x > rightEdge - SCROLL_ZONE ? SCROLL_STEP : 0;
}

/**
 * Creates the drag of one column. It keeps the place of the drop in `columnDrag`, scrolls the
 * table at its edges, and moves the column only at the end. `targets` are the allowed indexes.
 */
export default function createColumnDrag(
  table: Table,
  field: string,
  targets: ReadonlyArray<number>,
): ColumnDrag {
  const { api, elements, store } = table;
  const ownIndex = api.getColumnIndex(field, false);
  let point: Point | null = null;
  let frame = 0;

  /** Whether a drop at the point would leave the column where it was. */
  function isCanceledAt(place: Point) {
    const { keepColumnPositionIfDraggedOutside } = store.getProps();
    if (keepColumnPositionIfDraggedOutside === true) return false;
    return isOutside(table, place);
  }

  function showTarget(place: Point) {
    let targetIndex = ownIndex;
    if (!isCanceledAt(place)) {
      targetIndex = findTarget(table, targets, place) ?? ownIndex;
    }
    if (store.getState().columnDrag?.targetIndex === targetIndex) return;
    store.setState({ columnDrag: { field, targetIndex } });
  }

  function scroll() {
    if (point == null) return;
    const step = isCanceledAt(point) ? 0 : getScrollStep(table, point.x);
    if (step !== 0) {
      elements.viewport?.scrollBy({ left: step });
      showTarget(point);
    }
    frame = requestAnimationFrame(scroll);
  }

  return {
    isActive: () => point != null,
    moveTo(place) {
      if (point == null) {
        // The focused column stays in the page, also when it scrolls out of view.
        api.setColumnHeaderFocus(field);
        frame = requestAnimationFrame(scroll);
      }
      point = place;
      showTarget(place);
    },
    end(isDropped) {
      cancelAnimationFrame(frame);
      point = null;
      const targetIndex = store.getState().columnDrag?.targetIndex ?? ownIndex;
      store.batch(() => {
        store.setState({ columnDrag: null });
        if (isDropped && targetIndex !== ownIndex) {
          api.setColumnIndex(field, targetIndex);
        }
      });
    },
  };
}
