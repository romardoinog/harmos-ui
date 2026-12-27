import { isGroupingField } from "../../../core/fields";
import {
  DEFAULT_MIN_WIDTH,
  DEFAULT_WIDTH,
} from "../../../core/utils/to-column-state";
import toFinite from "../../../core/utils/to-finite";
import { type DataTableColumn } from "../../../types/column";
import shareWidth, { clampWidth, type FlexItem } from "./share-width";

/** In pixels. The name of a group stands beside its toggle and its number of rows. */
const GROUPING_WIDTH = 220;

function getFixedWidth(
  column: DataTableColumn,
  columnWidths: ReadonlyMap<string, number>,
): number | null {
  const { field, minWidth, maxWidth } = column;
  const min = toFinite(minWidth, DEFAULT_MIN_WIDTH);
  const max = toFinite(maxWidth, Number.POSITIVE_INFINITY);
  const ownWidth = toFinite(column.flex, 0) > 0 ? null : column.width;
  // The state can come from a storage that holds a text or an object here.
  const fixed = toFinite(columnWidths.get(field), toFinite(ownWidth, null));
  return fixed == null ? null : clampWidth(fixed, min, max);
}

/**
 * Returns the width of each shown column. A width of the state wins, then `flex`, then `width`. A
 * column without both shares the free space as `flex: 1`, and never gets less than 100 pixels. A
 * column with groups gets at least 220.
 */
export default function getColumnWidths(
  columns: ReadonlyArray<DataTableColumn>,
  columnWidths: ReadonlyMap<string, number>,
  viewportWidth: number,
): ReadonlyMap<string, number> {
  const widths = new Map<string, number>();
  const flexColumns: Array<DataTableColumn> = [];
  let freeSpace = viewportWidth;
  for (const column of columns) {
    const width = getFixedWidth(column, columnWidths);
    if (width == null) {
      flexColumns.push(column);
      continue;
    }
    widths.set(column.field, width);
    freeSpace -= width;
  }

  const items: Array<FlexItem> = [];
  for (const column of flexColumns) {
    const { field, minWidth, maxWidth } = column;
    const flex = toFinite(column.flex, 0);
    let defaultMin = isGroupingField(field) ? GROUPING_WIDTH : DEFAULT_WIDTH;
    if (flex > 0 && freeSpace > 0) defaultMin = DEFAULT_MIN_WIDTH;
    items.push({
      field,
      flex: flex > 0 ? flex : 1,
      min: toFinite(minWidth, defaultMin),
      max: toFinite(maxWidth, Number.POSITIVE_INFINITY),
    });
  }
  for (const [field, width] of shareWidth(items, freeSpace)) {
    widths.set(field, width);
  }
  return widths;
}
