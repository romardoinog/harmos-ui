import { type Table } from "../../../core/table";
import getPageStart from "../../../core/utils/get-page-start";
import getScrollArea from "../../../core/utils/get-scroll-area";
import getStickyHeight from "../../../core/utils/get-sticky-height";
import showsCards from "../../../core/utils/shows-cards";
import { type RowLayoutApi } from "../types";
import { selectPanelHeights } from "./select-row-positions";

type ScrollPosition = ReturnType<RowLayoutApi["getScrollPosition"]>;

/** Stores where the table is scrolled to, and reports a change. */
export function storeScrollPosition(
  table: Table,
  { top, start }: ScrollPosition,
): void {
  const { getState, setState, batch } = table.store;
  const { scrollTop, scrollStart } = getState();
  if (scrollTop === top && scrollStart === start) return;
  batch(() => {
    setState({ scrollTop: top, scrollStart: start });
    table.events.publish("scrollPositionChange", { top, start });
  });
}

/** Reads the scroll position of an element. The start is positive in both page directions. */
export function readScrollPosition(viewport: HTMLElement): ScrollPosition {
  return {
    // Safari goes below 0 while the page bounces at its top.
    top: Math.max(0, viewport.scrollTop),
    start: Math.abs(viewport.scrollLeft),
  };
}

/** Scrolls the table itself, and never the page. In pixels, and an axis without a value stays. */
export function scrollTo(
  table: Table,
  { top, start }: Partial<ScrollPosition>,
): void {
  const { scrollTop, scrollStart } = table.store.getState();
  const next = {
    top: Math.max(0, top ?? scrollTop),
    start: Math.max(0, start ?? scrollStart),
  };
  const { viewport } = table.elements;
  if (viewport == null) {
    storeScrollPosition(table, next);
    return;
  }
  // In a right-to-left page, `scrollLeft` counts below 0.
  const isRtl = getComputedStyle(viewport).direction === "rtl";
  viewport.scrollTop = next.top;
  viewport.scrollLeft = isRtl ? -next.start : next.start;
  // The browser stops at the last row, so the element knows the real position.
  storeScrollPosition(table, readScrollPosition(viewport));
}

/** Moves a range into a window by the shortest way. A range that is too long shows its start. */
function getScrollInto(
  position: number,
  windowSize: number,
  from: number,
  size: number,
) {
  if (from < position || size > windowSize) return from;
  return Math.max(position, from + size - windowSize);
}

/** Whether something around the table scrolls the rows, because it is as high as all of them. */
function scrollsWithPage({ elements: { viewport }, store }: Table): boolean {
  if (viewport == null || store.getProps().height != null) return false;
  const { clientHeight, scrollHeight } = viewport;
  // A class of the app can still limit the height, and then the table scrolls itself.
  return clientHeight > 0 && scrollHeight <= clientHeight;
}

/** Returns the place of a row of the page without its detail panel. Null if there is no such row. */
function getRowPlace(table: Table, indexOnPage: number) {
  const { tops, heights } = table.selectors.rowPositions();
  const from = tops[indexOnPage];
  const height = heights[indexOnPage];
  const id = table.selectors.pageRowIds()[indexOnPage];
  if (from === undefined || height === undefined || id === undefined) {
    return null;
  }
  // With a panel higher than the view, a row that is in view already would jump to the top.
  return { from, height: height - (selectPanelHeights(table).get(id) ?? 0) };
}

/** Scrolls what is around the table until a row is in view. Returns false if nothing moved. */
function scrollPageToRow(table: Table, indexOnPage: number): boolean {
  const place = getRowPlace(table, indexOnPage);
  const { rows, viewport } = table.elements;
  if (place == null || rows == null || viewport == null) return false;
  const { from, height } = place;
  const area = getScrollArea(viewport);
  const position = area.top - rows.getBoundingClientRect().top;
  const next = getScrollInto(position, area.bottom - area.top, from, height);
  return area.scrollBy(next - position);
}

/**
 * Scrolls to a position that the app asks for. If the page or a dialog scrolls the rows, `top` is
 * the part of the table above its view.
 */
export function scrollToPosition(
  table: Table,
  { top, start }: Partial<ScrollPosition>,
): void {
  const { viewport } = table.elements;
  if (top == null || viewport == null || !scrollsWithPage(table)) {
    scrollTo(table, { top, start });
    return;
  }
  const area = getScrollArea(viewport);
  const tableTop = viewport.getBoundingClientRect().top - area.top;
  const hiddenPart = Math.max(0, -tableTop);
  // A table below the top of the area hides nothing, so 0 leaves the area where it is.
  if (top !== hiddenPart) area.scrollBy(tableTop + Math.max(0, top));
  if (start != null) scrollTo(table, { start });
}

/** Returns the index of the row at the top edge of the view. -1 if all rows are below the edge. */
function getIndexAtTop({ elements, selectors }: Table): number {
  const { viewport, rows } = elements;
  if (viewport == null || rows == null) return -1;
  const { top } = viewport.getBoundingClientRect();
  const viewTop = Math.max(top, getScrollArea(viewport).top);
  const distance = viewTop - rows.getBoundingClientRect().top;
  if (distance <= 0) return -1;
  return selectors
    .rowPositions()
    .tops.findLastIndex((rowTop) => rowTop <= distance);
}

/**
 * Runs a change of the row heights and keeps the row at the top of the view in its place. Without
 * it, the rows jump when one above them turns out higher than its estimate.
 */
export function keepTopRow(table: Table, changeHeights: () => void): void {
  const { rowPositions } = table.selectors;
  const index = getIndexAtTop(table);
  const topBefore = rowPositions().tops[index] ?? 0;
  changeHeights();
  const distance = (rowPositions().tops[index] ?? 0) - topBefore;
  const { viewport } = table.elements;
  if (distance === 0 || viewport == null) return;
  // React draws the new heights in a microtask that started before this one.
  queueMicrotask(() => {
    if (scrollsWithPage(table)) getScrollArea(viewport).scrollBy(distance);
    else viewport.scrollTop += distance;
  });
}

/** Returns the height of what scrolls away above the cards: the header filters and the pinned cards. */
function getHeightAboveCards(table: Table): number {
  const { viewport, rows } = table.elements;
  if (viewport == null || rows == null || !showsCards(table)) return 0;
  const { top } = viewport.getBoundingClientRect();
  return rows.getBoundingClientRect().top - top + viewport.scrollTop;
}

/** Returns the distance that brings a row of the page into view. Null if there is no such row. */
function getTopOfRow(table: Table, indexOnPage: number): number | null {
  const place = getRowPlace(table, indexOnPage);
  const { scrollTop, viewportHeight } = table.store.getState();
  if (place == null || viewportHeight === 0) return null;
  const windowSize = viewportHeight - getStickyHeight(table);
  const top = getHeightAboveCards(table) + place.from;
  return getScrollInto(scrollTop, windowSize, top, place.height);
}

/** Returns the distance that brings a column into view. Null if it is always there, or unknown. */
function getStartOfColumn(table: Table, columnIndex: number): number | null {
  const { visibleFields, byField, offsets, rowNumberWidth } =
    table.selectors.columns();
  const field = visibleFields[columnIndex] ?? null;
  const column = field == null ? null : (byField.get(field) ?? null);
  const { scrollStart, viewportWidth } = table.store.getState();
  if (column == null || column.pinnedSide != null) return null;
  if (viewportWidth === 0) return null;
  let startWidth = rowNumberWidth;
  let endWidth = 0;
  for (const visibleField of visibleFields) {
    const other = byField.get(visibleField);
    if (other?.pinnedSide === "start") startWidth += other.computedWidth;
    if (other?.pinnedSide === "end") endWidth += other.computedWidth;
  }
  // The row numbers and the pinned columns cover the first and the last part of the view.
  const from = (offsets.get(column.field) ?? 0) - startWidth;
  const windowSize = viewportWidth - startWidth - endWidth;
  return getScrollInto(scrollStart, windowSize, from, column.computedWidth);
}

/** Scrolls until a row of the page is in view. */
export function scrollToRowOfPage(table: Table, indexOnPage: number): void {
  if (scrollsWithPage(table)) {
    scrollPageToRow(table, indexOnPage);
    return;
  }
  const top = getTopOfRow(table, indexOnPage);
  if (top != null) scrollTo(table, { top });
}

/**
 * Brings the first row of a new page into view, because a press on a page button happens below the
 * rows. A table that the page scrolls moves only if its top is above the view, and any other table
 * scrolls itself. The `scroll-margin-top` of the table keeps it clear of a sticky bar.
 */
export function scrollToPageStart(table: Table): void {
  const { root, viewport } = table.elements;
  if (!scrollsWithPage(table)) {
    scrollTo(table, { top: 0 });
    return;
  }
  if (root == null || viewport == null) return;
  const isTopHidden =
    root.getBoundingClientRect().top < getScrollArea(viewport).top;
  if (isTopHidden) root.scrollIntoView({ block: "start" });
}

/** Scrolls until a cell is in view. Returns false if nothing moved. */
export function scrollToCell(
  table: Table,
  { rowIndex, columnIndex }: Parameters<RowLayoutApi["scrollToIndexes"]>[0],
): boolean {
  const before = table.store.getState();
  let top: number | null = null;
  let start: number | null = null;
  let hasPageMoved = false;
  if (rowIndex != null) {
    const indexOnPage = rowIndex - getPageStart(table);
    if (scrollsWithPage(table)) {
      hasPageMoved = scrollPageToRow(table, indexOnPage);
    } else top = getTopOfRow(table, indexOnPage);
  }
  if (columnIndex != null) start = getStartOfColumn(table, columnIndex);
  if (top == null && start == null) return hasPageMoved;
  scrollTo(table, {
    top: top ?? before.scrollTop,
    start: start ?? before.scrollStart,
  });
  const after = table.store.getState();
  return (
    hasPageMoved ||
    before.scrollTop !== after.scrollTop ||
    before.scrollStart !== after.scrollStart
  );
}
