import { useCallback, useState } from "react";

import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import showsCards from "../../core/utils/shows-cards";
import { type ColumnAlign } from "../../features/columns/types";
import ColumnLetter from "../formulas/ColumnLetter";
import { JUSTIFY } from "../shell/align-classes";
import { ComputedBadge, FilterBadge } from "./ColumnBadges";
import ColumnMenu, { canPersonOpenMenu } from "./ColumnMenu";
import ColumnResizeHandle, { canPersonResize } from "./ColumnResizeHandle";
import ColumnTitle from "./ColumnTitle";
import startColumnDrag from "./start-column-drag";

/** What a drag of columns does with this one: it moves, or the moved one lands at an edge. */
function getDragRole({ api, store }: Table, field: string) {
  const { columnDrag } = store.getState();
  if (columnDrag == null) return null;
  if (columnDrag.field === field) return "moved";
  if (api.getColumnIndex(field, false) !== columnDrag.targetIndex) return null;
  const isBehind =
    columnDrag.targetIndex > api.getColumnIndex(columnDrag.field, false);
  return isBehind ? "dropAtEnd" : "dropAtStart";
}

/**
 * The space that ends the text before the menu button. The button lies partly over the padding of the
 * cell, so only the rest is added: 28px from the edge with a mouse, and 40px for a finger. With a
 * mouse, a title in the middle gets it at both sides, so its text stays in the middle. A narrow one
 * gets it only at the side of the button: its text moves a little, but both sides would cut it off.
 * The automatic width measures the space of both sides, as `NARROW_TITLE` in the styles explains.
 */
const MENU_SPACE = {
  start:
    "pointer-fine:pe-[calc(var(--has-menu)*(--spacing(7)-var(--cell-end)))] pointer-coarse:pe-[calc(--spacing(10)-var(--cell-end))]",
  center:
    "pointer-fine:px-[calc(var(--has-menu)*(--spacing(7)-var(--cell-end)))] pointer-fine:[:not([style*=--has-menu])>&[data-narrow]]:ps-0 pointer-coarse:pe-[calc(--spacing(10)-var(--cell-end))]",
  end: "pointer-fine:ps-[calc(var(--has-menu)*(--spacing(7)-var(--cell-start)))] pointer-coarse:ps-[calc(--spacing(10)-var(--cell-start))]",
} as const satisfies Record<ColumnAlign, string>;

/**
 * A column under this width, in pixels, gives its title less padding and no idle arrow.
 * The title cell reads `data-narrow` for that. A container query needs a cell whose width ignores
 * its content, and `autosizeColumns` measures the content through that width.
 */
const NARROW_WIDTH = 128;

/** The line where the dragged column would land. It covers the line of the resize handle. */
function DropMark({ dragRole }: { dragRole: ReturnType<typeof getDragRole> }) {
  if (dragRole !== "dropAtStart" && dragRole !== "dropAtEnd") return null;
  return (
    <span
      className={`absolute inset-y-0 z-2 w-0.5 bg-accent ${dragRole === "dropAtEnd" ? "end-0" : "start-0"}`}
    />
  );
}

/** Returns the ref of the part that a finger drags. A drag must not scroll the page too. */
function useTouchDragRef() {
  const { store } = useTable();
  const [element, setElement] = useState<HTMLElement | null>(null);
  const ref = useCallback(
    (node: HTMLElement | null) => {
      setElement(node);
      // React adds passive listeners, and those cannot stop a scroll.
      node?.addEventListener(
        "touchmove",
        (event) => {
          if (store.getState().columnDrag != null) event.preventDefault();
        },
        { passive: false },
      );
    },
    [store],
  );
  return { ref, element };
}

/**
 * What stands in the cell of a title: the title with its marks, the menu, and the edge that
 * changes the width. A person drags the title to move the column.
 */
export default function ColumnHeader({
  field,
  titleId,
}: {
  field: string;
  /** The id of the text that names the cell for a screen reader. */
  titleId: string;
}) {
  const table = useTable();
  const column = useTableValue(({ api }) => api.getColumn(field));
  const isCard = useTableValue(showsCards);
  const canResize = useTableValue((source) => {
    const current = source.api.getColumn(field);
    return current != null && canPersonResize(source, current);
  });
  const hasMenu = useTableValue((source) => canPersonOpenMenu(source, field));
  const dragRole = useTableValue((source) => getDragRole(source, field));
  const { ref, element } = useTouchDragRef();
  if (column == null) return null;

  // Above the cards the titles stand in a line of text, so they line up with no value.
  const align = isCard ? "start" : column.headerAlign;
  // Above the cards, the button stands in the line of the title and needs no added space.
  const menuSpace = hasMenu && !isCard ? MENU_SPACE[align] : "";
  const badges = (
    <>
      <ComputedBadge field={field} />
      <FilterBadge field={field} isCard={isCard} />
    </>
  );
  const content = (
    <>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the keys of the cell move it too. */}
      <div
        ref={ref}
        data-narrow={column.computedWidth < NARROW_WIDTH || undefined}
        className={`flex min-w-0 flex-auto items-center gap-1 self-stretch select-none ${JUSTIFY[align]} ${menuSpace} ${dragRole === "moved" ? "opacity-50" : ""}`}
        onPointerDown={(event) => startColumnDrag(table, field, event)}
        onContextMenu={(event) => {
          // A long press on Android also opens the menu of the browser.
          if (dragRole != null) event.preventDefault();
        }}
      >
        {/* The text of a title at the end comes last, so it ends where its values end. */}
        {align === "end" ? badges : null}
        <ColumnLetter field={field} />
        <ColumnTitle column={column} titleId={titleId} align={align} />
        {align === "end" ? null : badges}
      </div>
      <ColumnMenu column={column} titleElement={element} />
      <DropMark dragRole={dragRole} />
    </>
  );
  if (isCard) {
    return (
      // Above the cards, each button is as high and wide as a medium one of the library.
      <div className="relative flex min-w-0 items-center gap-1 [&_button]:min-h-10 [&_button]:min-w-10 pointer-coarse:[&_button]:min-h-11 pointer-coarse:[&_button]:min-w-11">
        {content}
      </div>
    );
  }
  return (
    <>
      {content}
      {canResize ? <ColumnResizeHandle column={column} /> : null}
    </>
  );
}
