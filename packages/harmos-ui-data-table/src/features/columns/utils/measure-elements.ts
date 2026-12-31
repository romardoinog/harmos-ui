/**
 * What an element needs to become as wide as its content, also inside of a table row. A title counts
 * its menu button too, so its text still fits while the button shows.
 */
const CONTENT_SIZE = {
  position: "absolute",
  width: "max-content",
  "min-width": "0",
  "max-width": "none",
  "--has-menu": "1",
} as const;

/**
 * Returns the width that each element needs for its whole content, in pixels. It changes every
 * element first and measures afterwards, so the browser computes the layout only once.
 */
export default function measureElements(
  elements: ReadonlyArray<HTMLElement>,
): ReadonlyArray<number> {
  const styles: Array<string | null> = [];
  for (const element of elements) {
    styles.push(element.getAttribute("style"));
    for (const [property, value] of Object.entries(CONTENT_SIZE)) {
      element.style.setProperty(property, value, "important");
    }
  }
  const widths: Array<number> = [];
  for (const element of elements) {
    widths.push(Math.ceil(element.getBoundingClientRect().width));
  }
  for (let index = 0; index < elements.length; index++) {
    const style = styles[index] ?? null;
    if (style == null) elements[index]?.removeAttribute("style");
    else elements[index]?.setAttribute("style", style);
  }
  return widths;
}
