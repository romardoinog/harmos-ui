import { type Table } from "../../core/table";
import { useTable, useTableValue } from "../../core/table-context";
import showsCards from "../../core/utils/shows-cards";
import { type RowLayoutState } from "../../features/row-layout/types";
import { type RowId } from "../../features/rows/types";
import { GROUPING_FIELD } from "../../features/tree/types";
import { LEVEL_INDENT } from "./GroupingCell";
import useMoveAnnouncements from "./use-move-announcements";

/** The height of the line, in pixels. */
const LINE_HEIGHT = 2;

interface Box {
  top: number;
  height: number;
}

/** Returns the place of a row with the open rows under it. Null if the page does not show it. */
function getBranchBox({ api, selectors }: Table, id: RowId): Box | null {
  const rowIds = selectors.pageRowIds();
  const { tops, heights } = selectors.rowPositions();
  const index = rowIds.indexOf(id);
  if (index === -1) return null;
  const depth = api.getRowNode(id)?.depth ?? 0;
  let last = index;
  for (let next = index + 1; next < rowIds.length; next++) {
    const node = api.getRowNode(rowIds[next] ?? "");
    if (node == null || node.depth <= depth) break;
    last = next;
  }
  const top = tops[index] ?? 0;
  return { top, height: (tops[last] ?? 0) + (heights[last] ?? 0) - top };
}

/** Returns where the line starts: at the text of its level in the tree, or at the edge of the table. */
function getLineStart(table: Table, level: number): number | string {
  const { byField, offsets } = table.selectors.columns();
  const column = byField.get(GROUPING_FIELD);
  const hasColumns =
    !showsCards(table) && table.store.getProps().listView !== true;
  if (column === undefined || !hasColumns) return level * LEVEL_INDENT;
  // A pinned column stays in view, while the line scrolls with the rows.
  const isPinned = column.pinnedSide === "start";
  const scrolled = isPinned ? table.store.getState().scrollStart : 0;
  const offset = offsets.get(GROUPING_FIELD) ?? 0;
  const start = scrolled + offset + level * LEVEL_INDENT;
  // The first cell has more space at its start than the others.
  const padding = offset === 0 ? "--edge-padding" : "--cell-padding";
  return `calc(var(${padding}) + ${start}px)`;
}

function Mark({ drag }: { drag: NonNullable<RowLayoutState["rowDrag"]> }) {
  const table = useTable();
  const { totalHeight } = useTableValue(({ selectors }) =>
    selectors.rowPositions(),
  );
  const { id, targetId, dropPosition } = drag;
  const source = getBranchBox(table, id);
  const target = targetId == null ? null : getBranchBox(table, targetId);
  let line: number | null = null;
  if (target != null && dropPosition !== "inside") {
    line = target.top + (dropPosition === "below" ? target.height : 0);
    // At both ends of the rows, the line stays inside of them.
    line = Math.min(line - LINE_HEIGHT / 2, totalHeight - LINE_HEIGHT);
  }
  const level = table.api.getRowNode(targetId ?? id)?.depth ?? 0;
  const lineStart = useTableValue((current) => getLineStart(current, level));
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-1 overflow-hidden"
    >
      {source == null ? null : (
        <div className="absolute inset-x-0 bg-card/60" style={source} />
      )}
      {target != null && dropPosition === "inside" ? (
        <div
          className="absolute inset-x-0 bg-accent/10 outline-2 -outline-offset-2 outline-accent"
          style={target}
        />
      ) : null}
      {line == null ? null : (
        <div
          className="absolute end-0 bg-accent"
          style={{
            top: Math.max(0, line),
            height: LINE_HEIGHT,
            insetInlineStart: lineStart,
          }}
        />
      )}
    </div>
  );
}

/** The line that shows where a dragged row would go. */
export default function RowDropMark() {
  // This part is in the page once per table, also while no row moves.
  useMoveAnnouncements();
  const drag = useTableValue(({ store }) => store.getState().rowDrag);
  return drag == null ? null : <Mark drag={drag} />;
}
