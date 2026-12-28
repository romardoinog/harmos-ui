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

/** A link stops its heading 96 pixels below the top of the window (`src/styles.css`), so this is a little lower. */
const READING_LINE = 128;

/**
 * Returns the id of the heading whose section a person reads, or null in the text above the first one.
 * At the end of the page, a short section cannot reach the reading line. There, the last heading counts,
 * or the heading of the pressed link if it stands below the line.
 */
export function getCurrentHeading({
  headings,
  isAtEnd,
  targetId,
}: CurrentHeadingParams): string | null {
  let current: string | null = null;
  let last: string | null = null;
  let isTargetBelow = false;
  for (const { id, top } of headings) {
    last = id;
    if (top <= READING_LINE) current = id;
    else if (id === targetId) isTargetBelow = true;
  }
  if (current == null || !isAtEnd) return current;
  return isTargetBelow ? targetId : last;
}
