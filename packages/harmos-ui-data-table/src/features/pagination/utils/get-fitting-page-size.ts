import { type Table } from "../../../core/table";
import selectHasFilterRow from "../../../core/utils/select-has-filter-row";
import showsCards from "../../../core/utils/shows-cards";
import selectGroupLevels from "../../columns/utils/select-group-levels";
import {
  getReservedEndSpace,
  getTopSpace,
} from "../../row-layout/utils/edge-spaces";
import {
  getOwnHeight,
  getOwnSpacing,
  type RowSizing,
  readRowSizing,
} from "../../row-layout/utils/select-row-sizes";
import { type RowId } from "../../rows/types";
import selectPagedRows from "./select-paged-rows";

/** The top-level rows from the first page on, as far as the table knows them. */
export interface FirstRows {
  ids: ReadonlyArray<RowId>;
  rows: ReadonlyMap<RowId, object>;
}

const DEFAULT_HEADER_HEIGHT = 44;

/**
 * Returns the height of the column titles, their groups and their filters, in pixels. Cards have only
 * the filters.
 */
function getHeadHeight(table: Table, factor: number): number {
  const props = table.store.getProps();
  if (props.listView === true) return 0;
  const { columnHeaderHeight = DEFAULT_HEADER_HEIGHT } = props;
  const { columnGroupHeaderHeight = columnHeaderHeight } = props;
  let height = selectGroupLevels(table) * columnGroupHeaderHeight;
  if (!showsCards(table)) height += columnHeaderHeight;
  if (selectHasFilterRow(table)) {
    height += props.headerFilterHeight ?? columnHeaderHeight;
  }
  return height * factor + getTopSpace(table);
}

/** Returns the height of a row without its spacing, measured if the table has done that. */
function getKnownHeight(table: Table, sizing: RowSizing, id: RowId): number {
  const { height, isAuto } = getOwnHeight(sizing, id);
  if (!isAuto) return height;
  return table.store.getState().measuredRowHeights.get(id) ?? height;
}

/** Returns the height of the pinned rows and the totals, which show on every page. */
function getFixedRowsHeight(table: Table, sizing: RowSizing): number {
  const { top = [], bottom = [] } = table.store.getProps().pinnedRows ?? {};
  // `getRowHeight` does not run for a pinned row.
  let height = (top.length + bottom.length) * sizing.defaultHeight;
  for (const id of selectPagedRows(table).totals) {
    height += getKnownHeight(table, sizing, id);
  }
  return height;
}

/** Counts the rows that fit in a space. Below the known rows, it goes on with their average. */
function countFittingRows(
  table: Table,
  sizing: RowSizing,
  ids: ReadonlyArray<RowId>,
  space: number,
): number {
  // The row of the totals stands below the last row, so no other row is the last one then.
  const hasTotals = selectPagedRows(table).totals.length > 0;
  let usedSpace = 0;
  let fittingCount = 0;
  for (let index = 0, len = ids.length; index < len; index++) {
    const id = ids[index];
    if (id === undefined) continue;
    const top = usedSpace + getKnownHeight(table, sizing, id);
    // The app can give the last row of a page another space, and each row could be that one.
    const last = getOwnSpacing(sizing, id, { index, isLast: !hasTotals });
    if (top + last.top + last.bottom <= space) fittingCount = index + 1;
    const inner = getOwnSpacing(sizing, id, { index, isLast: false });
    usedSpace = top + inner.top + inner.bottom;
    if (usedSpace > space) return fittingCount;
  }
  if (fittingCount < ids.length) return fittingCount;
  const average = usedSpace > 0 ? usedSpace / ids.length : sizing.defaultHeight;
  return fittingCount + Math.floor((space - usedSpace) / average);
}

/**
 * Returns how many rows fit in the scroll area below the titles. Null before it has a size. It
 * counts from the first row of the table and not of the open page, because that row does not depend
 * on the page size. A closed and an open group count the same, and a detail panel does not count.
 */
export default function getFittingPageSize(
  table: Table,
  { ids, rows }: FirstRows,
): number | null {
  const { viewportHeight } = table.store.getState();
  if (viewportHeight === 0) return null;
  const sizing = { ...readRowSizing(table), rows };
  const usedHeight =
    getHeadHeight(table, sizing.densityFactor) +
    getFixedRowsHeight(table, sizing) +
    getReservedEndSpace(table);
  const space = viewportHeight - usedHeight;
  return Math.max(1, countFittingRows(table, sizing, ids, space));
}
