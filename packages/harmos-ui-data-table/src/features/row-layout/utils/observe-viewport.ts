import { type Table } from "../../../core/table";
import getScrollArea from "../../../core/utils/get-scroll-area";
import {
  changeHeights,
  createResizeObserver,
} from "../../../core/utils/observe-resize";
import showsCards from "../../../core/utils/shows-cards";
import {
  readScrollPosition,
  scrollTo,
  storeScrollPosition,
} from "./scroll-table";

const DEFAULT_SCROLL_END_THRESHOLD = 80;

/** In pixels. The stored part of the screen moves in these steps, so most scrolls draw nothing. */
const SCREEN_STEP = 200;

/**
 * Whether a table that had a size is hidden now, for example in a closed tab. It keeps its size and
 * its rows, so that what a person typed in a row is still there when the table shows again.
 */
function isHidden({ store }: Table, { clientWidth, clientHeight }: Element) {
  const isEmpty = clientWidth === 0 && clientHeight === 0;
  return isEmpty && store.getState().viewportHeight > 0;
}

/** Stores the size of the scroll area, and reports a new one. */
function measureViewport(table: Table, viewport: HTMLElement) {
  const { getState, getProps, setState, batch } = table.store;
  const { clientWidth: width, clientHeight: height } = viewport;
  const { viewportWidth, viewportHeight } = getState();
  if (width === viewportWidth && height === viewportHeight) return;
  if (isHidden(table, viewport)) return;
  batch(() => {
    setState({ viewportWidth: width, viewportHeight: height });
    getProps().onResize?.({ width, height });
    table.events.publish("resize", { width, height });
  });
}

/**
 * Stores which part of the rows shows, if the scroll position of the table does not tell it: when
 * the page scrolls, and in cards, where the titles scroll away with the rows.
 */
function measureScreen(table: Table, viewport: HTMLElement) {
  if (isHidden(table, viewport)) return;
  const { getState, getProps, setState } = table.store;
  const { rows } = table.elements;
  const hasHeight = getProps().height != null;
  if (
    (hasHeight && !showsCards(table)) ||
    rows == null ||
    viewport.clientHeight === 0
  ) {
    setState({ screenWindow: null });
    return;
  }
  const view = hasHeight
    ? viewport.getBoundingClientRect()
    : { top: 0, bottom: innerHeight };
  const distance = rows.getBoundingClientRect().top;
  const start = Math.max(0, view.top - distance);
  const end = Math.max(0, view.bottom - distance);
  const top = Math.floor(start / SCREEN_STEP) * SCREEN_STEP;
  const bottom = Math.ceil(end / SCREEN_STEP) * SCREEN_STEP;
  const last = getState().screenWindow;
  if (last?.top === top && last.bottom === bottom) return;
  setState({ screenWindow: { top, bottom } });
}

/** Returns where the rows stand, and how much of them is left below the view, in pixels. */
function readRowsScroll(table: Table, viewport: HTMLElement) {
  const { rows } = table.elements;
  if (table.store.getProps().height != null || rows == null) {
    const { scrollTop, scrollHeight, clientHeight } = viewport;
    return { place: scrollTop, rest: scrollHeight - clientHeight - scrollTop };
  }
  const { top, bottom } = rows.getBoundingClientRect();
  // A class of the app can still limit the height, and then the table cuts the rows off.
  const edge = Math.min(
    getScrollArea(viewport).bottom,
    viewport.getBoundingClientRect().bottom,
  );
  return { place: top, rest: bottom - edge };
}

/**
 * Returns the function that reports the end of the rows, once per number of rows and visit. Rows
 * that do not fill the view have their end there without a scroll.
 */
function createScrollEndReport(table: Table, viewport: HTMLElement) {
  let lastPlace = readRowsScroll(table, viewport).place;
  let reportedCount: number | null = null;
  return ({ isScroll }: { isScroll: boolean }) => {
    const { place, rest } = readRowsScroll(table, viewport);
    // A scroll to the side does not reach the end of the rows.
    if (isScroll && place === lastPlace) return;
    lastPlace = place;
    const { getProps } = table.store;
    const { scrollEndThreshold = DEFAULT_SCROLL_END_THRESHOLD } = getProps();
    if (rest > scrollEndThreshold) {
      reportedCount = null;
      return;
    }
    const visibleRowsCount = table.selectors.pageRowIds().length;
    if (visibleRowsCount === reportedCount) return;
    // The next rows are a new list, which can have as many rows as the old one.
    if (visibleRowsCount === 0) reportedCount = null;
    // Without a layout or rows, there is no end to see yet.
    if (!isScroll && (viewport.clientHeight === 0 || visibleRowsCount === 0)) {
      return;
    }
    reportedCount = visibleRowsCount;
    getProps().onRowsScrollEnd?.({ visibleRowsCount });
    table.events.publish("rowsScrollEnd", { visibleRowsCount });
  };
}

/** Calls `onResize` for each new size of the table, of its rows and of what is around it. */
function observeSizes(
  { rows }: Table["elements"],
  viewport: HTMLElement,
  onResize: () => void,
): () => void {
  // The DOM of the tests has no layout, and so no observer.
  const observer =
    typeof ResizeObserver === "undefined"
      ? null
      : createResizeObserver(onResize);
  observer?.observe(viewport);
  // With a `height`, more rows change only the size of their own element.
  if (rows != null) observer?.observe(rows);
  // Something above the table that opens or closes moves the rows without a scroll.
  let around = viewport.parentElement;
  while (around != null) {
    observer?.observe(around);
    around = around.parentElement;
  }
  return () => observer?.disconnect();
}

/** Follows the size, the scroll position and the place of the scroll area. Returns the clean-up. */
export default function observeViewport(table: Table): () => void {
  const { viewport } = table.elements;
  if (viewport == null) return () => {};
  const element = viewport;

  function measure() {
    table.store.batch(() => {
      // The width decides whether the rows are cards, and `measureScreen` needs to know it.
      measureViewport(table, element);
      measureScreen(table, element);
    });
  }
  measure();
  const { scrollTop, scrollStart } = table.store.getState();
  // The app can start the table at the place where a person left it.
  if (scrollTop > 0 || scrollStart > 0) scrollTo(table, {});

  const reportScrollEnd = createScrollEndReport(table, element);
  function handleScroll() {
    table.store.batch(() => {
      storeScrollPosition(table, readScrollPosition(element));
      measureScreen(table, element);
    });
    reportScrollEnd({ isScroll: true });
  }
  function handlePageScroll({ target }: Event) {
    // The table itself has its own listener, and a scroll inside of a cell moves no row.
    if (target instanceof Node && element.contains(target)) return;
    measureScreen(table, element);
    reportScrollEnd({ isScroll: true });
  }
  element.addEventListener("scroll", handleScroll, { passive: true });
  // `capture` also hears an element around the table that scrolls.
  const pageOptions = { capture: true, passive: true };
  document.addEventListener("scroll", handlePageScroll, pageOptions);

  reportScrollEnd({ isScroll: false });
  let isStopped = false;
  function handleResize() {
    if (isStopped) return;
    measure();
    reportScrollEnd({ isScroll: false });
  }
  window.addEventListener("resize", handleResize);
  const stopSizes = observeSizes(table.elements, element, () => {
    // At once, because rows that come into view must not be missing for a frame.
    measureScreen(table, element);
    // A new width can turn the rows into cards, and the end of the rows can load more of them.
    changeHeights(handleResize);
  });
  return () => {
    isStopped = true;
    element.removeEventListener("scroll", handleScroll);
    document.removeEventListener("scroll", handlePageScroll, pageOptions);
    window.removeEventListener("resize", handleResize);
    stopSizes();
  };
}
