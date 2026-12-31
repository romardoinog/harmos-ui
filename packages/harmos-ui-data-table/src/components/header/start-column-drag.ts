import { type PointerEvent as ReactPointerEvent } from "react";

import { type Table } from "../../core/table";
import ignoreNextClick from "../../core/utils/ignore-next-click";
import getColumnMoveTargets from "../../features/columns/utils/get-column-move-targets";
import { isFromPortal } from "../grid/use-cell-events";
import trackPointer from "../shell/track-pointer";
import createColumnDrag, { type Point } from "./create-column-drag";

/** How far a mouse moves before a press is a drag and not a click, in pixels. */
const MOUSE_DISTANCE = 5;

/** How long a finger rests before it drags, in milliseconds. A shorter move scrolls the table. */
const HOLD_MS = 350;

/** How far a resting finger may move, in pixels. */
const HOLD_DISTANCE = 8;

const FIELD = "input, textarea, select";

const toPoint = (event: { clientX: number; clientY: number }): Point => ({
  x: event.clientX,
  y: event.clientY,
});

/** Lets a person drag a column by its title: at once with a mouse, and after a hold by touch. */
export default function startColumnDrag(
  table: Table,
  field: string,
  event: ReactPointerEvent,
): void {
  if (!event.isPrimary || event.button !== 0 || isFromPortal(event)) return;
  // In a field of an own title, the same movement selects text.
  if (event.target instanceof Element && event.target.closest(FIELD) != null) {
    return;
  }
  const targets = getColumnMoveTargets(table, field);
  // The own place is one of the targets.
  if (targets.length < 2) return;

  const start = toPoint(event);
  const isTouch = event.pointerType === "touch";
  const drag = createColumnDrag(table, field, targets);
  const holdTimer = isTouch
    ? setTimeout(() => drag.moveTo(start), HOLD_MS)
    : undefined;

  const stop = trackPointer(event, {
    onMove(moved) {
      const point = toPoint(moved);
      const distance = Math.hypot(point.x - start.x, point.y - start.y);
      if (drag.isActive() || (!isTouch && distance > MOUSE_DISTANCE)) {
        drag.moveTo(point);
      } else if (isTouch && distance > HOLD_DISTANCE) {
        clearTimeout(holdTimer);
        stop();
      }
    },
    onEnd(isCanceled) {
      clearTimeout(holdTimer);
      if (!drag.isActive()) return;
      // Without a root, the table went away during the drag, and the app needs no new order.
      drag.end(!isCanceled && table.elements.root != null);
      ignoreNextClick();
    },
  });
}
