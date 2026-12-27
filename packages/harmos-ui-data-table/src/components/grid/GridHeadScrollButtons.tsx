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
 * Stands over the padding below the titles, so it ends where they end. It is as wide as the part of
 * the line that `CARD_TITLES` clears for a button, and as wide as a finger needs.
 */
const BUTTON =
  "absolute bottom-1 text-muted pointer-coarse:min-h-10 pointer-coarse:min-w-10";

/** Says at which ends of the line titles are out of view. It measures again after each change. */
function useHiddenTitles(rowRef: RefObject<HTMLDivElement | null>) {
  const places = useColumnPlaces();
  const [hasBefore, setHasBefore] = useState(false);
  const [hasAfter, setHasAfter] = useState(false);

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
    };
    const observer = createResizeObserver(measure);
    observer.observe(row);
    // A wider title makes the line longer, but the element of the line keeps its size.
    for (const title of row.children) observer.observe(title);
    row.addEventListener("scroll", measure, { passive: true });
    return () => {
      observer.disconnect();
      row.removeEventListener("scroll", measure);
    };
  }, [rowRef, places]);

  return { hasBefore, hasAfter };
}

/** Scrolls by the part of the line that no button and no fade covers, so no title is left out. */
function scrollByView(row: HTMLElement | null, isForward: boolean) {
  if (row == null) return;
  const { direction, scrollPaddingInlineStart } = getComputedStyle(row);
  // The scroll padding is as wide as a button with its fade. Without one the value is no number.
  const covered = Number.parseFloat(scrollPaddingInlineStart) || 0;
  const distance = row.clientWidth - covered * 2;
  const isToRight = isForward !== (direction === "rtl");
  row.scrollBy({ left: isToRight ? distance : -distance });
}

/**
 * The arrow buttons at the two ends of the titles above the cards. Each one shows only while titles
 * are out of view at its end. Render it right after the line, which reads the attributes of this
 * element to make room for a button. The Tab key skips the buttons, because the arrow keys move
 * through the titles and scroll the line.
 */
export default function GridHeadScrollButtons({
  rowRef,
}: {
  /** The line of titles, which scrolls sideways. */
  rowRef: RefObject<HTMLDivElement | null>;
}) {
  const { previousColumns, nextColumns } = useLabels();
  const { hasBefore, hasAfter } = useHiddenTitles(rowRef);
  return (
    <div
      data-titles-before={hasBefore || undefined}
      data-titles-after={hasAfter || undefined}
      className="relative h-0 print:hidden"
    >
      {hasBefore ? (
        <IconButton
          aria-label={previousColumns}
          tabIndex={-1}
          className={`${BUTTON} start-0`}
          // The button goes away at the end of the line, so a press must not take the focus.
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => scrollByView(rowRef.current, false)}
        >
          <ChevronLeftIcon className="rtl:-scale-x-100" />
        </IconButton>
      ) : null}
      {hasAfter ? (
        <IconButton
          aria-label={nextColumns}
          tabIndex={-1}
          className={`${BUTTON} end-0`}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => scrollByView(rowRef.current, true)}
        >
          <ChevronRightIcon className="rtl:-scale-x-100" />
        </IconButton>
      ) : null}
    </div>
  );
}
