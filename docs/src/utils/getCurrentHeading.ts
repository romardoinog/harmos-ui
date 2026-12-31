/** Where a heading stands in the window. */
export interface HeadingPosition {
  id: string;
  /** Distance from the top of the window to the heading, in pixels. Negative above the window. */
  top: number;
}

interface CurrentHeadingParams {
  /** In the order of the page. */
  headings: ReadonlyArray<HeadingPosition>;
  /** True if the page cannot scroll further down. */
  isAtEnd: boolean;
  /** The id in the address of the page, or null. */
  targetId: string | null;
}

/** A link stops its heading 96 pixels below the top of the window (`src/styles.css`). One pixel is room for a fraction. */
const LINK_STOP = 95;

/** A heading counts as reached a little below the place where a link stops it. */
const READING_LINE = 128;

/**
 * Returns the id of the heading whose section a person reads, or null in the text above the first one.
 * At the end of the page, a short section cannot reach the reading line. There, the last heading counts,
 * or the heading of the pressed link while it has not scrolled past the place where the link stops it.
 */
export function getCurrentHeading({
  headings,
  isAtEnd,
  targetId,
}: CurrentHeadingParams): string | null {
  let current: string | null = null;
  let last: string | null = null;
  let isTargetInView = false;
  for (const { id, top } of headings) {
    last = id;
    if (top <= READING_LINE) current = id;
    if (id === targetId && top >= LINK_STOP) isTargetInView = true;
  }
  if (current == null || !isAtEnd) return current;
  return isTargetInView ? targetId : last;
}
