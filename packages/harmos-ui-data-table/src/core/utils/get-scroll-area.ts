/** What scrolls the rows of a table that is as high as all of them. */
export interface ScrollArea {
  /** The part of the screen that shows the rows, in pixels from the top of the screen. */
  top: number;
  bottom: number;
  /** Scrolls down, or up below 0. Returns false if nothing moved. */
  scrollBy: (distance: number) => boolean;
}

/** Returns the nearest element around the table that scrolls. Null if only the page does. */
function findScroller(viewport: HTMLElement): HTMLElement | null {
  let element = viewport.parentElement;
  while (element != null && element !== document.body) {
    const { overflowY } = getComputedStyle(element);
    const canScroll = overflowY === "auto" || overflowY === "scroll";
    if (canScroll && element.scrollHeight > element.clientHeight) {
      return element;
    }
    element = element.parentElement;
  }
  return null;
}

/** Returns the area around the scroll area of the table: for example a dialog, or else the page. */
export default function getScrollArea(viewport: HTMLElement): ScrollArea {
  const scroller = findScroller(viewport);
  let top = 0;
  let bottom = window.innerHeight;
  if (scroller != null) {
    const start = scroller.getBoundingClientRect().top + scroller.clientTop;
    top = Math.max(top, start);
    bottom = Math.min(bottom, start + scroller.clientHeight);
  }
  const readPosition = () => scroller?.scrollTop ?? window.scrollY;
  return {
    top,
    bottom,
    scrollBy(distance) {
      if (distance === 0) return false;
      const before = readPosition();
      // A smooth scroll of the app would fall behind a key that a person holds down.
      (scroller ?? window).scrollBy({ top: distance, behavior: "instant" });
      return readPosition() !== before;
    },
  };
}
