import { type PointerEvent as ReactPointerEvent } from "react";
import SvgIcon from "@romardoinog/harmos-ui/SvgIcon";

import { useTable, useTableValue } from "../../core/table-context";
import canReorderRow from "../../features/row-layout/utils/can-reorder-row";
import { type RowId } from "../../features/rows/types";
import CellButton from "../cells/CellButton";
import { useAnnounce } from "../shell/shell-context";
import trackPointer from "../shell/track-pointer";
import useLabels from "../shell/use-labels";
import createRowDrag, { type RowDrop } from "./create-row-drag";

/** How far the pointer moves before a press is a drag, in pixels. */
const DRAG_DISTANCE = 4;

/** Two columns of dots, the usual sign for a part that a person can drag. */
function DotsIcon() {
  return (
    <SvgIcon fontSize="inherit">
      <path d="M9 4a1.75 1.75 0 1 0 0 3.5A1.75 1.75 0 0 0 9 4Zm6 0a1.75 1.75 0 1 0 0 3.5A1.75 1.75 0 0 0 15 4ZM9 10.25a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 0 0 0-3.5Zm6 0a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 0 0 0-3.5ZM9 16.5A1.75 1.75 0 1 0 9 20a1.75 1.75 0 0 0 0-3.5Zm6 0a1.75 1.75 0 1 0 0 3.5 1.75 1.75 0 0 0 0-3.5Z" />
    </SvgIcon>
  );
}

/** Returns what a press on the handle does: it moves the row after the pointer until the drop. */
function useRowDrag(id: RowId) {
  const table = useTable();
  const announce = useAnnounce();
  const { rowNotMoved, rowMoveCanceled } = useLabels();

  async function drop({ targetId, position }: RowDrop) {
    try {
      await table.api.setRowPosition(id, targetId, position);
    } catch (cause) {
      // The save of the new parent failed, and the app has no handler for it.
      announce(rowNotMoved);
      reportError(cause);
    }
  }

  return function startDrag(event: ReactPointerEvent<HTMLElement>) {
    // The cell would start a selection of cells.
    event.stopPropagation();
    if (!event.isPrimary || event.button !== 0) return;
    const { currentTarget: handle, clientX, clientY, pointerId } = event;
    const drag = createRowDrag(table, id);
    trackPointer(event, {
      onMove({ clientX: x, clientY: y }) {
        if (!drag.isActive()) {
          if (Math.hypot(x - clientX, y - clientY) < DRAG_DISTANCE) return;
          // The click after the drag then goes to the handle, and not to the row under it.
          handle.setPointerCapture(pointerId);
        }
        drag.moveTo({ x, y });
      },
      onEnd(isCanceled) {
        if (!drag.isActive()) return;
        const place = drag.end();
        if (isCanceled) announce(rowMoveCanceled);
        else if (place == null) announce(rowNotMoved);
        else void drop(place);
      },
    });
  };
}

interface RowDragCellProps {
  id: RowId;
  tabIndex: 0 | -1;
}

/** The handle that drags a row to another place. The keys of the table move the row too. */
export default function RowDragCell({ id, tabIndex }: RowDragCellProps) {
  const { moveRow, moveRowKeys } = useLabels();
  const startDrag = useRowDrag(id);
  const canMove = useTableValue((table) => canReorderRow(table, id));
  const isDragged = useTableValue(
    ({ store }) => store.getState().rowDrag?.id === id,
  );
  // In a tree, only the pointer can say whether a row goes next to or into another one.
  const hasKeys = useTableValue(
    ({ selectors }) => !selectors.rowTree().isNested,
  );
  return (
    <CellButton
      aria-label={moveRow}
      aria-keyshortcuts={
        hasKeys ? "Alt+ArrowUp Alt+ArrowDown Alt+Home Alt+End" : undefined
      }
      title={hasKeys ? moveRowKeys : moveRow}
      disabled={!canMove}
      tabIndex={tabIndex}
      className={`touch-none text-muted select-none ${isDragged ? "cursor-grabbing" : "cursor-grab"}`}
      onPointerDown={startDrag}
    >
      <DotsIcon />
    </CellButton>
  );
}
