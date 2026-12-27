import createSelector from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import { DEFAULT_BUFFER_PX } from "../constants";
import { type RenderRange } from "../types";
import selectRowSizes from "./select-row-sizes";

/**
 * Returns the first index that passes, or `length`. Every index behind a passing one must pass
 * too, so each step halves the search: 100,000 rows take 17 steps.
 */
function findFirstIndex(length: number, passes: (index: number) => boolean) {
  let low = 0;
  let high = length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (passes(middle)) high = middle;
    else low = middle + 1;
  }
  return low;
}

/** Returns the part of the rows that a person can see, in pixels from the first row. */
function getVisiblePart(table: Table, totalHeight: number) {
  const { scrollTop, viewportHeight, screenWindow } = table.store.getState();
  // The screen decides alone if it is set. The size of a table without a `height` is the one of its
  // last rows, and in cards `scrollTop` also counts the titles, which scroll away.
  if (screenWindow != null) {
    return { start: screenWindow.top, end: screenWindow.bottom };
  }
  // The rows can become fewer before the browser corrects its scroll position.
  const maxTop = Math.max(0, totalHeight - viewportHeight);
  const start = Math.min(scrollTop, maxTop);
  return { start, end: start + viewportHeight };
}

function getRowRange(table: Table) {
  const { rowBufferPx = DEFAULT_BUFFER_PX, disableVirtualization } =
    table.store.getProps();
  const { tops, heights, totalHeight } = table.selectors.rowPositions();
  const length = tops.length;
  if (
    disableVirtualization === true ||
    table.store.getState().viewportHeight === 0
  ) {
    return { firstRowIndex: 0, lastRowIndex: length };
  }
  const { start, end } = getVisiblePart(table, totalHeight);
  const first = findFirstIndex(
    length,
    (index) => (tops[index] ?? 0) + (heights[index] ?? 0) > start - rowBufferPx,
  );
  const last = findFirstIndex(
    length,
    (index) => (tops[index] ?? 0) >= end + rowBufferPx,
  );
  // A table that left the screen keeps one row, because the Tab key needs a cell to go to.
  const firstRowIndex = Math.max(0, Math.min(first, length - 1));
  const lastRowIndex = Math.max(last, Math.min(firstRowIndex + 1, length));
  return { firstRowIndex, lastRowIndex };
}

/** Returns the shown columns between the pinned ones. */
const selectMiddleFields = createSelector(
  (table: Table) => ({ columns: table.selectors.columns() }),
  ({ columns: { visibleFields, byField } }) =>
    visibleFields.filter((field) => byField.get(field)?.pinnedSide == null),
);

/** Whether each row must render all of its cells, for example to measure its height. */
function needsAllColumns(table: Table) {
  const {
    disableVirtualization,
    listView,
    virtualizeColumnsWithAutoRowHeight,
  } = table.store.getProps();
  if (table.store.getState().viewportWidth === 0) return true;
  if (disableVirtualization === true || listView === true) return true;
  if (virtualizeColumnsWithAutoRowHeight === true) return false;
  return selectRowSizes(table).autoIds.size > 0;
}

function getColumnRange(table: Table) {
  const fields = selectMiddleFields(table);
  const length = fields.length;
  if (needsAllColumns(table)) {
    return { firstColumnIndex: 0, lastColumnIndex: length };
  }
  const { columnBufferPx = DEFAULT_BUFFER_PX } = table.store.getProps();
  const { scrollStart, viewportWidth } = table.store.getState();
  const { offsets, byField } = table.selectors.columns();
  const start = scrollStart - columnBufferPx;
  const end = scrollStart + viewportWidth + columnBufferPx;
  const getOffset = (index: number) => offsets.get(fields[index] ?? "") ?? 0;
  const getWidth = (index: number) =>
    byField.get(fields[index] ?? "")?.computedWidth ?? 0;
  const first = findFirstIndex(
    length,
    (index) => getOffset(index) + getWidth(index) > start,
  );
  const last = findFirstIndex(length, (index) => getOffset(index) >= end);
  // One more column at each side lets the arrow keys reach the next cell.
  return {
    firstColumnIndex: Math.max(0, first - 1),
    lastColumnIndex: Math.min(length, last + 1),
  };
}

/** Returns the rows and columns to render. It is the same object until one of its ends moves. */
const selectRenderRange = createSelector(
  (table: Table) => ({ ...getRowRange(table), ...getColumnRange(table) }),
  (range): RenderRange => range,
);

export default selectRenderRange;
