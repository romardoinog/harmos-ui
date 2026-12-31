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
  const { api, elements, events, store } = table;
  const { field, pinnedSide, computedWidth: startWidth } = column;
  const hadOwnWidth = store.getState().columnWidths.has(field);
  const startX = event.clientX;
  const isRtl = getComputedStyle(event.currentTarget).direction === "rtl";
  // A column at the end grows towards the start, because its other edge cannot move.
  const direction = isRtl === (pinnedSide === "end") ? 1 : -1;
  let width: number | null = null;

  function takeBack() {
    api.setColumnWidth(field, startWidth);
    if (hadOwnWidth) return;
    // With a stored width, a column with `flex` would not grow with the table any more.
    const columnWidths = new Map(store.getState().columnWidths);
    columnWidths.delete(field);
    store.setState({ columnWidths });
  }

  const stop = trackPointer(event, {
    onMove({ clientX }) {
      // Without a root, the table went away during the drag, for example with its page.
      if (elements.root == null) {
        stop();
        return;
      }
      width = startWidth + (clientX - startX) * direction;
      events.publish("columnResize", { field, width });
    },
    onEnd(isCanceled) {
      if (elements.root == null) return;
      // The edge can stop at `minWidth` while the pointer goes on over the title. A click there
      // would sort the column.
      ignoreNextClick();
      // A press without a move keeps the share of a column with `flex`.
      if (width == null) return;
      if (isCanceled) store.batch(takeBack);
      else api.setColumnWidth(field, width);
    },
  });
}

/**
 * The line of the handle. While the title sets `--has-menu` to 1, so with its menu button, the line
 * is as high as the title and darker. With 0, the mix is the plain line colour.
 */
const LINE =
  "h-[max(--spacing(4),var(--has-menu)*100%)] w-px bg-[color-mix(in_srgb,color-mix(in_srgb,var(--color-ink)_28%,var(--color-card))_calc(var(--has-menu)*100%),var(--color-line))]";

/** The line while the pointer is over the handle or drags it. */
const ACTIVE_LINE =
  "group-active/resize:h-full group-active/resize:w-0.5 group-active/resize:bg-accent group-hover/resize:h-full group-hover/resize:w-0.5 group-hover/resize:bg-accent";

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
    // biome-ignore lint/a11y/useKeyWithClickEvents: the title around it takes the keys that resize.
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label={resizeColumn(headerName)}
      aria-valuenow={Math.round(column.computedWidth)}
      aria-valuemin={minWidth}
      aria-valuemax={Number.isFinite(maxWidth) ? maxWidth : undefined}
      className={`group/resize absolute inset-y-0 z-1 flex w-3 cursor-col-resize touch-none items-center select-none pointer-coarse:w-5 ${isAtStart ? "start-0" : "end-0 justify-end"}`}
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={handleDoubleClick}
      onPointerDown={(event) => startResize(table, column, event)}
    >
      <span className={`${LINE} ${ACTIVE_LINE}`} />
    </div>
  );
}
