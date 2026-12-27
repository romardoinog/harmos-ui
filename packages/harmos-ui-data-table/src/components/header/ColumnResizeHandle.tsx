import { type MouseEvent, type PointerEvent } from "react";

import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import ignoreNextClick from "../../core/utils/ignore-next-click";
import { type ColumnState } from "../../types/column";
import trackPointer from "../shell/track-pointer";
import useLabels from "../shell/use-labels";

/** Whether a person can change the width of a column. `api.setColumnWidth` always works. */
export function canPersonResize({ store }: Table, column: ColumnState) {
  if (store.getProps().disableColumnResize === true) return false;
  return column.resizable !== false;
}

/** Follows the pointer from the edge of a column. The width changes at each move. */
function startResize(table: Table, column: ColumnState, event: PointerEvent) {
  if (!event.isPrimary || event.button !== 0) return;
  const { api, events } = table;
  const { field, pinnedSide, computedWidth: startWidth } = column;
  const startX = event.clientX;
  const isRtl = getComputedStyle(event.currentTarget).direction === "rtl";
  // A column at the end grows towards the start, because its other edge cannot move.
  const direction = isRtl === (pinnedSide === "end") ? 1 : -1;
  let width: number | null = null;
  trackPointer(event, {
    onMove({ clientX }) {
      width = startWidth + (clientX - startX) * direction;
      events.publish("columnResize", { field, width });
    },
    onEnd(isCanceled) {
      // The edge can stop at `minWidth` while the pointer goes on over the title. A click there
      // would sort the column.
      ignoreNextClick();
      // A press without a move keeps the share of a column with `flex`.
      if (width == null) return;
      api.setColumnWidth(field, isCanceled ? startWidth : width);
    },
  });
}

/** The edge of a title that a person drags to change the width. A double-click fits the content. */
export default function ColumnResizeHandle({
  column,
}: {
  column: ColumnState;
}) {
  const table = useTable();
  const { resizeColumn } = useLabels();
  const { field, headerName, pinnedSide, minWidth, maxWidth } = column;
  const canAutosize = useTableValue(
    ({ store }) => store.getProps().disableAutosize !== true,
  );

  function handleDoubleClick(event: MouseEvent) {
    event.stopPropagation();
    if (!canAutosize) return;
    const { autosizeOptions } = table.store.getProps();
    void table.api.autosizeColumns({ ...autosizeOptions, columns: [field] });
  }

  const isAtStart = pinnedSide === "end";
  return (
    // The padding keeps the short line beside the text of a title that has the space of the frame.
    // Without it, the long line of a pointer over the edge reaches the frame.
    // biome-ignore lint/a11y/useKeyWithClickEvents: the title around it takes the keys that resize.
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={resizeColumn(headerName)}
      aria-valuenow={Math.round(column.computedWidth)}
      aria-valuemin={minWidth}
      aria-valuemax={Number.isFinite(maxWidth) ? maxWidth : undefined}
      className={`group/resize absolute inset-y-0 z-1 flex w-2 cursor-col-resize touch-none items-center select-none pointer-coarse:w-5 [[data-top-space]>*>&]:pt-1 [[data-top-space]>*>&:is(:hover,:active)]:pt-0 ${isAtStart ? "start-0" : "end-0 justify-end"}`}
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={handleDoubleClick}
      onPointerDown={(event) => startResize(table, column, event)}
    >
      <span className="h-4 w-px bg-line group-active/resize:h-full group-active/resize:w-0.5 group-active/resize:bg-accent group-hover/resize:h-full group-hover/resize:w-0.5 group-hover/resize:bg-accent" />
    </div>
  );
}
