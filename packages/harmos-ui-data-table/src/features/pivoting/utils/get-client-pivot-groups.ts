import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import {
  type PivotGroup,
  type PivotLevel,
  sortPivotGroups,
} from "./pivot-groups";
import readPivotKey from "./read-pivot-key";

/** The column groups of the rows, with the group that each row belongs to. */
export interface ClientPivotGroups {
  groups: ReadonlyArray<PivotGroup>;
  /** The keys from the outer group to the inner one, by row. */
  paths: ReadonlyMap<RowId, ReadonlyArray<string>>;
}

/** Builds one group per value of each level, in the order of the pivot model. */
export default function getClientPivotGroups(
  table: Table,
  rows: ReadonlyMap<RowId, object>,
  levels: ReadonlyArray<PivotLevel>,
): ClientPivotGroups {
  const groups: Array<PivotGroup> = [];
  const groupByPath = new Map<string, PivotGroup>();
  const paths = new Map<RowId, ReadonlyArray<string>>();

  for (const [rowId, row] of rows) {
    const path: Array<string> = [];
    let siblings = groups;
    for (const { column } of levels) {
      const { value, title } = readPivotKey(table, rowId, row, column);
      path.push(title);
      const pathText = JSON.stringify(path);
      let group = groupByPath.get(pathText);
      if (group == null) {
        group = { key: title, title, value, rowId, children: [] };
        groupByPath.set(pathText, group);
        siblings.push(group);
      }
      siblings = group.children;
    }
    paths.set(rowId, path);
  }

  function sortLevel(siblings: Array<PivotGroup>, depth: number) {
    const level = levels[depth];
    if (level == null) return;
    sortPivotGroups(siblings, level);
    for (const { children } of siblings) sortLevel(children, depth + 1);
  }

  sortLevel(groups, 0);
  return { groups, paths };
}
