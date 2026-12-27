import { useCallback, useState } from "react";

import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import showsCards from "../../core/utils/shows-cards";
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

const CENTER_SPACE = "pointer-fine:ps-[calc(var(--has-menu)*--spacing(5))]";

/** The line where the dragged column would land. */
function DropMark({ isAtEnd }: { isAtEnd: boolean }) {
  return (
    <span
      className={`absolute inset-y-0 z-1 w-0.5 bg-accent ${isAtEnd ? "end-0" : "start-0"}`}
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
  // The empty space at the start has the width of the menu button, so the title stays in the middle.
  const centerClass = align === "center" && hasMenu ? CENTER_SPACE : "";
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
        className={`flex min-w-0 flex-auto items-center gap-1 self-stretch select-none ${JUSTIFY[align]} ${centerClass} ${dragRole === "moved" ? "opacity-50" : ""}`}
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
      {dragRole === "dropAtStart" || dragRole === "dropAtEnd" ? (
        <DropMark isAtEnd={dragRole === "dropAtEnd"} />
      ) : null}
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
