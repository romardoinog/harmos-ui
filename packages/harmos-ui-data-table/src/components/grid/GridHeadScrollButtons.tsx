import { type RefObject, useEffect, useState } from "react";
import IconButton from "@romardoinog/harmos-ui/IconButton";

import { createResizeObserver } from "../../core/utils/observe-resize";
import { HAS_LAYOUT } from "../shell/has-layout";
import useLabels from "../shell/use-labels";
import { useColumnPlaces } from "./column-places";

import {
  ChevronLeftIcon,
  ChevronRightIcon,
} from "@romardoinog/harmos-ui/icons";

/** The browser rounds scroll positions, so a line at its end can still miss up to 1 pixel. */
const ROUNDING = 1;

/**
 * The button is 40px wide, also for a finger, because `CARD_TITLES` clears that much of the line for
 * it. Its `top` is the middle of the line, so the button moves up by half of its own height.
 */
const BUTTON =
  "absolute -translate-y-1/2 text-muted pointer-coarse:min-h-10 pointer-coarse:min-w-10";

/**
 * Give a button the same gap to the frame as the outer buttons of the toolbar and the footer.
 * `CARD_TITLES` adds this gap to the part of the line that it clears.
 */
const AT_START = "start-[calc(var(--edge-padding)-var(--edge-shift))]";
const AT_END = "end-[calc(var(--edge-padding)-var(--edge-shift))]";

/**
 * Says at which ends of the line titles are out of view, and where the middle of the line is, in
 * pixels from its top. It measures again after each change.
 */
function useTitleLine(rowRef: RefObject<HTMLDivElement | null>) {
  const places = useColumnPlaces();
  const [hasBefore, setHasBefore] = useState(false);
  const [hasAfter, setHasAfter] = useState(false);
  const [middle, setMiddle] = useState(0);

  // `places` is a dependency because other columns bring other title elements to observe.
  useEffect(() => {
    const row = rowRef.current;
    if (!HAS_LAYOUT || row == null) return undefined;
    const measure = () => {
      const { scrollLeft, scrollWidth, clientWidth } = row;
      // In a right-to-left page, `scrollLeft` counts below 0. In Safari it passes 0 to the other
      // side while the line bounces at its start, so `Math.abs` would report hidden titles there.
      const isRtl = getComputedStyle(row).direction === "rtl";
      const start = isRtl ? -scrollLeft : scrollLeft;
      setHasBefore(start > ROUNDING);
      setHasAfter(scrollWidth - clientWidth - start > ROUNDING);
      // The line centres its titles. A title with a button is higher for a finger, so the height of
      // the line is known only here.
      setMiddle(row.offsetHeight / 2);
    };
    const observer = createResizeObserver(measure);
    // The padding of the line changes with the toolbar, and only the border box takes it in.
    observer.observe(row, { box: "border-box" });
    // A wider title makes the line longer, but the element of the line keeps its size.
    for (const title of row.children) observer.observe(title);
    row.addEventListener("scroll", measure, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", measure);
    };
  }, [rowRef, places]);

  return { hasBefore, hasAfter, middle };
}

/** The titles of the line. A column with a control, such as the checkbox, has no text to read. */
const TITLES = "[role=columnheader]:not([data-control])";

/** Returns the distance of both edges of each title from the start of the line, in pixels. */
function getTitleEdges(row: HTMLElement, isRtl: boolean) {
  const line = row.getBoundingClientRect();
  return Array.from(row.querySelectorAll(TITLES), (title) => {
    const { left, right } = title.getBoundingClientRect();
    if (isRtl) return { start: line.right - right, end: line.right - left };
    return { start: left - line.left, end: right - line.left };
  });
}

/**
 * Scrolls to the next titles that are not whole in the readable area, which is the part of the line
 * that no button and no fade covers. Forward, the first title that passes the end of the area comes
 * to its start. Backward, the last title that begins before the area comes to its end, or to its
 * start if the title is wider than the area. So each title that fits is whole after some press.
 */
function scrollByView(row: HTMLElement | null, isForward: boolean) {
  if (row == null) return;
  const { direction, scrollPaddingInlineStart } = getComputedStyle(row);
  const isRtl = direction === "rtl";
  // The scroll padding is as wide as a button with its fade. Without one the value is no number.
  const areaStart = Number.parseFloat(scrollPaddingInlineStart) || 0;
  const areaEnd = row.clientWidth - areaStart;
  const edges = getTitleEdges(row, isRtl);

  // If no title is left to stop at, the line goes to its end.
  let distance = isForward ? row.scrollWidth : -row.scrollWidth;
  if (isForward) {
    // A title that is wider than the area still passes its end from the start of the area.
    const next = edges.find(
      ({ start, end }) =>
        start > areaStart + ROUNDING && end > areaEnd + ROUNDING,
    );
    if (next != null) distance = next.start - areaStart;
  } else {
    const last = edges.findLast(({ start }) => start < areaStart - ROUNDING);
    // `Math.min` takes the longer way back. For a wider title, that is the one to the start.
    if (last != null) {
      distance = Math.min(last.start - areaStart, last.end - areaEnd);
    }
  }
  row.scrollBy({ left: isRtl ? -distance : distance });
}

interface ScrollButtonProps {
  rowRef: RefObject<HTMLDivElement | null>;
  /** The distance from the top of the line to its middle, in pixels. */
  middle: number;
  /** Whether the button stands at the end of the line and scrolls to the titles there. */
  isForward: boolean;
}

function ScrollButton({ rowRef, middle, isForward }: ScrollButtonProps) {
  const { previousColumns, nextColumns } = useLabels();
  const Icon = isForward ? ChevronRightIcon : ChevronLeftIcon;
  return (
    <IconButton
      aria-label={isForward ? nextColumns : previousColumns}
      tabIndex={-1}
      className={`${BUTTON} ${isForward ? AT_END : AT_START}`}
      style={{ top: middle }}
      // The button goes away at the end of the line, so a press must not take the focus.
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => scrollByView(rowRef.current, isForward)}
    >
      <Icon className="rtl:-scale-x-100" />
    </IconButton>
  );
}

/**
 * The arrow buttons at the two ends of the titles above the cards. Each one shows only while titles
 * are out of view at its end. A grid may hold only rows, so the buttons stand outside of it and lie
 * over its first line. Render this right before the grid, because the line reads the attributes of
 * this element to make room for a button. The Tab key skips the buttons, because the arrow keys move
 * through the titles and scroll the line.
 */
export default function GridHeadScrollButtons({
  rowRef,
}: {
  /** The line of titles, which scrolls sideways. */
  rowRef: RefObject<HTMLDivElement | null>;
}) {
  const { hasBefore, hasAfter, middle } = useTitleLine(rowRef);
  return (
    <div
      data-titles-before={hasBefore || undefined}
      data-titles-after={hasAfter || undefined}
      className="relative z-1 h-0 print:hidden"
    >
      {hasBefore ? (
        <ScrollButton rowRef={rowRef} middle={middle} isForward={false} />
      ) : null}
      {hasAfter ? (
        <ScrollButton rowRef={rowRef} middle={middle} isForward />
      ) : null}
    </div>
  );
}
