import {
  type KeyboardEvent,
  type RefObject,
  type UIEvent,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";

import {
  getNearestStop,
  measureView,
  moveCarousel,
} from "../utils/carouselMeasures";

/**
 * Returns the last slide that the viewport can start with, and whether the viewport has a size.
 * The number of slides in view follows the breakpoint, so only the browser knows it.
 */
function useLastStop(
  viewportRef: RefObject<HTMLDivElement | null>,
  count: number,
  firstKey: string | null,
  isVertical: boolean,
) {
  const [last, setLast] = useState(count - 1);
  const [hasSize, setHasSize] = useState(false);
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (viewport == null || count === 0) return;
    const update = () => {
      const view = measureView(viewport, isVertical);
      setLast(view.last);
      setHasSize(view.hasSize);
    };
    update();
    // A test environment such as jsdom has no `ResizeObserver`.
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(update);
    observer.observe(viewport);
    // The slides change their size alone if `slidesPerView` changes.
    const slide = viewport.firstElementChild;
    if (slide != null) observer.observe(slide);
    return () => observer.disconnect();
    // `firstKey` is not read above: a new first slide is a new element to observe.
  }, [viewportRef, count, firstKey, isVertical]);
  return { last: Math.max(Math.min(last, count - 1), 0), hasSize };
}

/**
 * Says where an arrow key goes: `1` is on, `-1` is back, and `null` is any other key. In a
 * right-to-left row, the next slide is on the left.
 */
function getKeyStep(event: KeyboardEvent, isVertical: boolean, isRtl: boolean) {
  // A field or a slider inside a slide needs its own arrow keys.
  if (event.target !== event.currentTarget) return null;
  // These are shortcuts of the browser: Alt and the left arrow go back a page.
  if (event.altKey || event.ctrlKey || event.metaKey) return null;
  let keys = ["ArrowLeft", "ArrowRight"];
  if (isVertical) keys = ["ArrowUp", "ArrowDown"];
  else if (isRtl) keys = ["ArrowRight", "ArrowLeft"];
  if (event.key === keys[0]) return -1;
  return event.key === keys[1] ? 1 : null;
}

/**
 * Scrolls the viewport to the current slide, and reports the slide that a person scrolls to.
 * Returns the handlers of the viewport for that.
 */
function useScrollSync(
  viewportRef: RefObject<HTMLDivElement | null>,
  current: number,
  hasSize: boolean,
  isVertical: boolean,
  goTo: (index: number) => void,
) {
  // The slide that the viewport stands at or moves to. Null until it has a size to move in.
  const goal = useRef<number | null>(null);
  // True while the viewport moves by itself. It then passes slides that nobody chose.
  const isMoving = useRef(false);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (viewport == null) return;
    if (!hasSize) {
      // A browser can forget the scroll position of a hidden element, so the move starts again.
      goal.current = null;
      return;
    }
    if (goal.current === current) return;
    // The first move is instant, so that the page does not open with a scroll.
    const isInstant = goal.current == null;
    goal.current = current;
    isMoving.current = moveCarousel(viewport, current, isVertical, isInstant);
  }, [viewportRef, current, hasSize, isVertical]);

  const onScroll = (event: UIEvent<HTMLElement>) => {
    const nearest = getNearestStop(event.currentTarget, isVertical);
    // A viewport that hides during a scroll sends its last event before `hasSize` changes.
    if (goal.current == null || nearest == null) return;
    const isAtGoal = nearest === goal.current;
    if (isMoving.current && isAtGoal) isMoving.current = false;
    if (isMoving.current || isAtGoal) return;
    goal.current = nearest;
    // `scrollend` can follow in the same frame, and its handler needs the index that is kept.
    flushSync(() => goTo(nearest));
  };
  // A parent can refuse the slide that a person scrolled to, and the viewport then goes back to the
  // slide of the index.
  const onScrollEnd = (event: UIEvent<HTMLElement>) => {
    const viewport = event.currentTarget;
    const nearest = getNearestStop(viewport, isVertical);
    if (goal.current == null || nearest == null || nearest === current) return;
    goal.current = current;
    isMoving.current = moveCarousel(viewport, current, isVertical, false);
  };
  // A person who touches the viewport takes over from a move that still runs.
  const takeOver = () => {
    isMoving.current = false;
  };
  return { onScroll, onScrollEnd, onTouchStart: takeOver, onWheel: takeOver };
}

interface CarouselScrollOptions {
  /** The number of slides. */
  count: number;
  /** The key of the first slide, or null if it has none. */
  firstKey: string | null;
  index: number | undefined;
  defaultIndex: number;
  loop: boolean;
  isVertical: boolean;
  isRtl: boolean;
  onChange: ((index: number) => void) | undefined;
}

/**
 * Keeps the index of a `Carousel` and the scroll position of its viewport equal. A new index
 * scrolls the viewport, and a scroll by a person sets the index. `isMovedByPerson` is false on load,
 * after an index that the app sets by itself, and after a move that a controlled parent refuses.
 */
export default function useCarouselScroll({
  count,
  firstKey,
  index,
  defaultIndex,
  loop,
  isVertical,
  isRtl,
  onChange,
}: CarouselScrollOptions) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [ownIndex, setOwnIndex] = useState(defaultIndex);
  const { last, hasSize } = useLastStop(
    viewportRef,
    count,
    firstKey,
    isVertical,
  );
  const current = Math.min(Math.max(index ?? ownIndex, 0), last);
  // The slide that the person asked for last. Null after the app moves to another slide.
  const [asked, setAsked] = useState<number | null>(null);
  const [seen, setSeen] = useState(current);
  // `seen` matters only after a move by the person, so a move by the app alone renders once.
  if (asked != null && seen !== current) {
    setSeen(current);
    // Without this, autoplay would announce the asked slide each time it comes around again.
    if (asked !== current) setAsked(null);
  }
  const isMovedByPerson = count > 0 && asked === current;

  const goTo = (next: number) => {
    if (next === current) return;
    setAsked(next);
    setSeen(current);
    setOwnIndex(next);
    onChange?.(next);
  };
  const scrollProps = useScrollSync(
    viewportRef,
    current,
    hasSize,
    isVertical,
    goTo,
  );

  const step = (by: 1 | -1) => {
    const next = current + by;
    if (next >= 0 && next <= last) goTo(next);
    else if (loop) goTo(next < 0 ? last : 0);
    // An arrow at the end is disabled and drops the focus, so the viewport takes it.
    if (!loop && (next <= 0 || next >= last)) {
      viewportRef.current?.focus({ preventScroll: true });
    }
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const by = getKeyStep(event, isVertical, isRtl);
    if (by == null) return;
    event.preventDefault();
    step(by);
  };

  // The element that scrolls takes the focus, so that the arrow keys work.
  const viewportProps = {
    ...scrollProps,
    ref: viewportRef,
    tabIndex: 0,
    onKeyDown,
  };
  return { viewportProps, current, last, isMovedByPerson, goTo, step };
}
