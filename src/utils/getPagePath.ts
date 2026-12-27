/**
 * Returns the path of a page without the slash at its end, the form that the menus compare.
 * A static host can add the slash when it serves `components/button/index.html`.
 * @example
 * getPagePath("/components/button/") // → "/components/button"
 * getPagePath("/") // → "/"
 */
export function getPagePath(pathname: string): string {
  const isRoot = pathname.length <= 1;
  return isRoot || !pathname.endsWith("/") ? pathname : pathname.slice(0, -1);
}
