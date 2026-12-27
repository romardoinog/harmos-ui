import { type Table } from "../table";
import showsCards from "./shows-cards";

/**
 * Returns the height of what stays in view while the table scrolls: the titles and the pinned rows.
 * In cards, nothing stays.
 */
export default function getStickyHeight(table: Table): number {
  const { viewport } = table.elements;
  if (viewport == null || showsCards(table)) return 0;
  const { scrollHeight, clientHeight } = viewport;
  if (scrollHeight <= clientHeight) return 0;
  const { totalHeight } = table.selectors.rowPositions();
  return Math.max(0, scrollHeight - totalHeight);
}
