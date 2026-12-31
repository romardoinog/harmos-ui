import { type Table } from "../../../core/table";
import { type ColumnState } from "../../../types/column";
import { type ColumnGroup } from "../../columns/types";

/** The title of a column group above one of its columns. */
export interface GroupTitle {
  /** The ids of the group and of the groups above it, so two groups never look the same. */
  key: string;
  title: string;
}

/** Neighbours with the same title, which a sheet or a print shows as one cell. */
export interface TitleSpan {
  title: string;
  /** Counts from 0. */
  start: number;
  length: number;
}

function addTitles(
  titles: Map<string, string>,
  groups: ReadonlyArray<ColumnGroup>,
) {
  for (const group of groups) {
    titles.set(group.groupId, group.headerName ?? group.groupId);
    for (const child of group.children) {
      if ("groupId" in child) addTitles(titles, [child]);
    }
  }
}

/** Returns one row of titles for each level of the column groups. */
export default function getGroupTitles(
  table: Table,
  columns: ReadonlyArray<ColumnState>,
): ReadonlyArray<ReadonlyArray<GroupTitle | null>> {
  const titles = new Map<string, string>();
  addTitles(titles, table.selectors.columnGroups());
  if (titles.size === 0) return [];
  const paths = columns.map(({ field }) => table.api.getColumnGroupPath(field));
  let depth = 0;
  for (const path of paths) depth = Math.max(depth, path.length);
  const levels: Array<ReadonlyArray<GroupTitle | null>> = [];
  for (let level = 0; level < depth; level++) {
    levels.push(
      paths.map((path) => {
        const groupId = path[level];
        if (groupId == null) return null;
        const key = JSON.stringify(path.slice(0, level + 1));
        return { key, title: titles.get(groupId) ?? groupId };
      }),
    );
  }
  return levels;
}

/** Joins the neighbours of one level that belong to the same group. */
export function getTitleSpans(
  titles: ReadonlyArray<GroupTitle | null>,
): ReadonlyArray<TitleSpan> {
  const spans: Array<TitleSpan> = [];
  for (let start = 0, len = titles.length; start < len; ) {
    const key = titles[start]?.key ?? null;
    let end = start + 1;
    while (end < len && (titles[end]?.key ?? null) === key) end++;
    spans.push({
      title: titles[start]?.title ?? "",
      start,
      length: end - start,
    });
    start = end;
  }
  return spans;
}
