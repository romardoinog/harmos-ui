import createSelector from "../../core/create-selector";
import { type ColumnLookup, type Table } from "../../core/table";
import {
  type ColumnGroup,
  type PinnedSide,
} from "../../features/columns/types";
import selectGroupPaths, {
  type GroupPath,
} from "../../features/columns/utils/select-group-paths";

/** Neighbour columns under one group title. The distances and widths are in pixels. */
export interface GroupSegment {
  /** Null above columns without a group on this level. */
  group: ColumnGroup | null;
  fields: ReadonlyArray<string>;
  /** The index of the first column among the shown ones, from 0. */
  index: number;
  offset: number;
  width: number;
  side: PinnedSide | null;
  /** The distance of a pinned segment from its edge. */
  inset: number;
}

const NO_PATH: GroupPath = [];

/** Whether two columns stand under the same groups, from the top to a level. */
function hasSameGroups(level: number, a: GroupPath, b: GroupPath) {
  // Neighbours without a title share one empty cell.
  if (a[level] === undefined && b[level] === undefined) return true;
  for (let i = 0; i <= level; i++) {
    if (a[i]?.groupId !== b[i]?.groupId) return false;
  }
  return true;
}

function getSegments(
  { visibleFields, byField, offsets, totalWidth }: ColumnLookup,
  paths: ReadonlyMap<string, GroupPath>,
  level: number,
): ReadonlyArray<GroupSegment> {
  const segments: Array<GroupSegment> = [];
  const getPath = (field: string) => paths.get(field) ?? NO_PATH;
  let start = 0;
  while (start < visibleFields.length) {
    const first = visibleFields[start] ?? "";
    const path = getPath(first);
    const side = byField.get(first)?.pinnedSide ?? null;
    let end = start;
    let width = 0;
    for (; end < visibleFields.length; end++) {
      const field = visibleFields[end] ?? "";
      const column = byField.get(field);
      if ((column?.pinnedSide ?? null) !== side) break;
      if (!hasSameGroups(level, path, getPath(field))) break;
      width += column?.computedWidth ?? 0;
    }
    const offset = offsets.get(first) ?? 0;
    segments.push({
      group: path[level] ?? null,
      fields: visibleFields.slice(start, end),
      index: start,
      offset,
      width,
      side,
      inset: side === "end" ? totalWidth - offset - width : offset,
    });
    start = end;
  }
  return segments;
}

/** Returns the group titles of each level, the outer level first. */
export const selectGroupSegments = createSelector(
  (table: Table) => ({
    columns: table.selectors.columns(),
    paths: selectGroupPaths(table),
  }),
  ({ columns, paths }): ReadonlyArray<ReadonlyArray<GroupSegment>> => {
    let levels = 0;
    for (const field of columns.visibleFields) {
      levels = Math.max(levels, paths.get(field)?.length ?? 0);
    }
    const rows: Array<ReadonlyArray<GroupSegment>> = [];
    for (let level = 0; level < levels; level++) {
      rows.push(getSegments(columns, paths, level));
    }
    return rows;
  },
);
