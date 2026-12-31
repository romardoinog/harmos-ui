/** Reads the four values that stand for the layout of the slides. No read goes to a slide. */
function readLayout(viewport: HTMLElement, isVertical: boolean) {
  const size = isVertical ? viewport.clientHeight : viewport.clientWidth;
  const content = isVertical ? viewport.scrollHeight : viewport.scrollWidth;
  return {
    isVertical,
    size,
    // How far the viewport can scroll.
    max: content - size,
    count: viewport.childElementCount,
  };
}

type Layout = ReturnType<typeof readLayout>;

interface Measures extends Layout {
  /** The place of each slide, in pixels from the first slide. */
  offsets: ReadonlyArray<number>;
}

/** The last measures of each viewport. Without them, each scroll event would read every slide. */
const keptMeasures = new WeakMap<HTMLElement, Measures>();

/** Reads the layout and the place of each slide, and keeps them for the next scroll events. */
function measureCarousel(viewport: HTMLElement, isVertical: boolean) {
  const offsets: Array<number> = [];
  for (const slide of viewport.children) {
    if (!(slide instanceof HTMLElement)) continue;
    offsets.push(isVertical ? slide.offsetTop : slide.offsetLeft);
  }
  const start = offsets[0] ?? 0;
  // In a right-to-left row, the offsets and the scroll position are both negative.
  for (let i = 0, len = offsets.length; i < len; i++) {
    offsets[i] = Math.abs((offsets[i] ?? 0) - start);
  }
  const measures: Measures = { ...readLayout(viewport, isVertical), offsets };
  keptMeasures.set(viewport, measures);
  return measures;
}

/**
 * Returns the kept measures if the layout is still the same, and measures again if not. With
 * `slidesPerView={1}`, a new gap moves the slides and changes no slide size, only `max`.
 */
function getMeasures(viewport: HTMLElement, isVertical: boolean) {
  const kept = keptMeasures.get(viewport);
  const layout = readLayout(viewport, isVertical);
  if (
    kept != null &&
    kept.isVertical === isVertical &&
    kept.size === layout.size &&
    kept.max === layout.max &&
    kept.count === layout.count
  ) {
    return kept;
  }
  return measureCarousel(viewport, isVertical);
}

/** Reads how far the viewport is scrolled from its start, in pixels. */
function readScroll(viewport: HTMLElement, isVertical: boolean) {
  return Math.abs(isVertical ? viewport.scrollTop : viewport.scrollLeft);
}

/**
 * The last slide that the viewport can start with. With two slides in view, it is the one before
 * the last. The browser rounds the sizes, so one pixel counts as equal.
 */
function getLast({ offsets, size, max }: Measures) {
  const last = offsets.length - 1;
  // A hidden carousel has no size yet.
  if (size === 0) return last;
  const found = offsets.findIndex((offset) => offset >= max - 1);
  return found === -1 ? last : found;
}

/**
 * Reads the last slide that the viewport can start with, and whether the viewport has a size.
 * A hidden one has none, for example in a closed panel.
 */
export function measureView(viewport: HTMLElement, isVertical: boolean) {
  const measures = measureCarousel(viewport, isVertical);
  return { last: getLast(measures), hasSize: measures.size > 0 };
}

/**
 * The slide that stands nearest to the start of the viewport. A hidden viewport has only zeros to
 * read, which would look like the last slide, so the answer is null.
 */
export function getNearestStop(viewport: HTMLElement, isVertical: boolean) {
  const measures = getMeasures(viewport, isVertical);
  const { offsets, size, max } = measures;
  if (size === 0) return null;
  const scroll = readScroll(viewport, isVertical);
  if (scroll >= max - 1) return getLast(measures);
  let nearest = 0;
  let smallest = Number.POSITIVE_INFINITY;
  for (let i = 0, len = offsets.length; i < len; i++) {
    const distance = Math.abs((offsets[i] ?? 0) - scroll);
    if (distance < smallest) {
      smallest = distance;
      nearest = i;
    }
  }
  return nearest;
}

/**
 * Scrolls the viewport to a slide. The class of the viewport makes the move smooth. Returns
 * false if the viewport stands there already, because no `scroll` event follows then.
 */
export function moveCarousel(
  viewport: HTMLElement,
  index: number,
  isVertical: boolean,
  isInstant: boolean,
) {
  const { offsets, max } = measureCarousel(viewport, isVertical);
  // Read it before the move, because an instant move changes it.
  const scroll = readScroll(viewport, isVertical);
  const position = Math.min(offsets[index] ?? 0, max);
  if (isInstant) viewport.style.scrollBehavior = "auto";
  // `scrollIntoView` would also scroll the page.
  if (isVertical) {
    viewport.scrollTop = position;
  } else {
    const isRtl = getComputedStyle(viewport).direction === "rtl";
    viewport.scrollLeft = isRtl ? -position : position;
  }
  if (isInstant) viewport.style.scrollBehavior = "";
  return Math.abs(position - scroll) > 1;
}
