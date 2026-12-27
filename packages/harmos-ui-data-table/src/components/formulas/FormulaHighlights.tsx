import { type CSSProperties, useEffect } from "react";

import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import showsCards from "../../core/utils/shows-cards";
import { type PinnedSide } from "../../features/columns/types";
import { type FormulaArea } from "../../features/formulas/utils/resolve-reference";
import { type FormulaSession, useFormulaSession } from "./formula-session";
import getFormulaTargets from "./get-formula-targets";
import subscribeReferencePicking from "./subscribe-reference-picking";

/** The columns of an area at one edge or in the middle, in pixels. */
interface ColumnFrame {
  side: PinnedSide | null;
  start: number;
  width: number;
}

/** The place of an area among the rows of the page, in pixels. */
interface AreaFrame {
  top: number;
  height: number;
  /** An area over pinned and other columns has a part for each, because only some scroll. */
  parts: ReadonlyArray<ColumnFrame>;
}

/** Returns the frame of an area. Null if none of its rows is on the page. */
function getAreaFrame(
  { selectors }: Table,
  { ids, fields }: FormulaArea,
): AreaFrame | null {
  const areaIds = new Set(ids);
  const rowIds = selectors.pageRowIds();
  const { tops, heights } = selectors.rowPositions();
  let top: number | null = null;
  let bottom = 0;
  for (let i = 0, len = rowIds.length; i < len; i++) {
    const id = rowIds[i];
    if (id === undefined || !areaIds.has(id)) continue;
    const rowTop = tops[i] ?? 0;
    top ??= rowTop;
    bottom = rowTop + (heights[i] ?? 0);
  }

  const { byField, offsets } = selectors.columns();
  const parts: Array<ColumnFrame> = [];
  for (const field of fields) {
    const column = byField.get(field);
    if (column == null) continue;
    const { computedWidth: width, pinnedSide: side = null } = column;
    const last = parts.at(-1);
    if (last?.side === side) last.width += width;
    else parts.push({ side, start: offsets.get(field) ?? 0, width });
  }
  if (top == null || parts.length === 0) return null;
  return { top, height: bottom - top, parts };
}

/** Returns the place of a part in its line. A pinned part stays at its edge during a scroll. */
function getPartStyle(
  { side, start, width }: ColumnFrame,
  totalWidth: number,
): CSSProperties {
  if (side === "end") {
    const end = totalWidth - start - width;
    // The line puts this part at its end. A margin in front would stop it from sticking.
    return { width, marginInlineEnd: end, insetInlineEnd: end };
  }
  const style = { width, marginInlineStart: start };
  return side === "start" ? { ...style, insetInlineStart: start } : style;
}

/** Draws one frame. The parts have no line between them. */
function FrameParts({
  frame: { top, height, parts },
  className,
}: {
  frame: AreaFrame;
  className: string;
}) {
  const totalWidth = useTableValue(
    ({ selectors }) => selectors.columns().totalWidth,
  );
  return parts.map((part, index) => {
    let look = className;
    if (part.side != null) look += " sticky z-1";
    if (index > 0) look += " border-s-0";
    if (index < parts.length - 1) look += " border-e-0";
    return (
      <div
        key={part.side}
        className={`pointer-events-none absolute inset-x-0 flex ${part.side === "end" ? "justify-end" : ""}`}
        style={{ top, height }}
      >
        <div
          className={`shrink-0 border-2 border-(--reference-color) bg-(--reference-color)/8 ${look}`}
          style={getPartStyle(part, totalWidth)}
        />
      </div>
    );
  });
}

function TargetFrames({
  session: { text, cell },
  pickedStart,
}: {
  session: FormulaSession;
  /** The place in the text of the reference that the last click wrote. */
  pickedStart: number | null;
}) {
  const table = useTable();
  useTableValue(({ selectors }) => selectors.rowPositions());
  useTableValue(({ selectors }) => selectors.columns());
  const drawn = new Set<string>();
  return getFormulaTargets(table, text, cell).map((target) => {
    const { start, area, colorClass } = target;
    const frame = getAreaFrame(table, area);
    const place = JSON.stringify(frame);
    // The same cells have the same colour, and one frame is enough for them.
    if (frame == null || drawn.has(place)) return null;
    drawn.add(place);
    const line = start === pickedStart ? "border-solid" : "border-dashed";
    return (
      <FrameParts
        key={start}
        frame={frame}
        className={`${line} ${colorClass}`}
      />
    );
  });
}

/**
 * The frames around the cells that the formula in edit mode reads. It also lets a click on a cell
 * write its reference into that formula.
 */
export default function FormulaHighlights() {
  const table = useTable();
  const { session, picked } = useFormulaSession();
  // Cards and the list view have no columns to put a frame around.
  const hasColumns = useTableValue(
    (source) =>
      !showsCards(source) && source.store.getProps().listView !== true,
  );
  useEffect(() => subscribeReferencePicking(table), [table]);
  if (session == null || !hasColumns) return null;
  const pickedStart = picked?.text === session.text ? picked.start : null;
  return <TargetFrames session={session} pickedStart={pickedStart} />;
}
