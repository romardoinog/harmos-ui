import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";

/** Marks the root element, so a table inside of a detail panel keeps its own cells. */
export const ROOT_ATTRIBUTE = "data-table-root";

/** Holds the id on the element of a row. */
export const ROW_ID_ATTRIBUTE = "data-row-id";

/** Holds the field on the element of a cell. */
export const CELL_FIELD_ATTRIBUTE = "data-cell-field";

/** Holds the field on the element of a column title. */
export const HEADER_FIELD_ATTRIBUTE = "data-header-field";

/**
 * Marks a text that the table draws itself in a cell or a title. If the text is cut off, a tooltip
 * shows all of it. The content of the app has no mark, so it gets no second tooltip.
 */
export const TEXT_ATTRIBUTE = "data-cell-text";

/** Marks an open detail panel. It stands in the grid, but its content has a focus of its own. */
export const DETAIL_PANEL_ATTRIBUTE = "data-detail-panel";

/** Returns the selector for an attribute with a value that can hold any character. */
function getSelector(attribute: string, value: string) {
  const text = value.replace(
    /["\\\n\r\f]/g,
    (character) => `\\${character.charCodeAt(0).toString(16)} `,
  );
  return `[${attribute}="${text}"]`;
}

/** Returns the first match that belongs to this table, not to one inside of a detail panel. */
export function findInTable(
  table: Table,
  selector: string,
): HTMLElement | null {
  const { root } = table.elements;
  if (root == null) return null;
  for (const element of root.querySelectorAll<HTMLElement>(selector)) {
    if (element.closest(`[${ROOT_ATTRIBUTE}]`) === root) return element;
  }
  return null;
}

/** Returns the element of a row. Null if the row is not in the page now. */
export function findRowElement(table: Table, id: RowId): HTMLElement | null {
  return findInTable(table, getSelector(ROW_ID_ATTRIBUTE, String(id)));
}

/** Returns the element of a cell. Null if the cell is not in the page now. */
export function findCellElement(
  table: Table,
  id: RowId,
  field: string,
): HTMLElement | null {
  const row = getSelector(ROW_ID_ATTRIBUTE, String(id));
  const cell = getSelector(CELL_FIELD_ATTRIBUTE, field);
  return findInTable(table, `${row} ${cell}`);
}

/** Returns the element of a column title. Null if the title is not in the page now. */
export function findHeaderElement(
  table: Table,
  field: string,
): HTMLElement | null {
  return findInTable(table, getSelector(HEADER_FIELD_ATTRIBUTE, field));
}
