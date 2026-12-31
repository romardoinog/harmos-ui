import createSelector from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import { type ColumnGroup } from "../types";

/** The groups above a column, the outer one first. */
export type GroupPath = ReadonlyArray<ColumnGroup>;

function addPaths(
  paths: Map<string, GroupPath>,
  groups: ReadonlyArray<ColumnGroup>,
  parents: GroupPath,
) {
  for (const group of groups) {
    const path = [...parents, group];
    for (const child of group.children) {
      if ("groupId" in child) addPaths(paths, [child], path);
      else paths.set(child.field, path);
    }
  }
}

/** Returns the groups above each column by field. A column without a group is not there. */
const selectGroupPaths = createSelector(
  (table: Table) => ({ groups: table.selectors.columnGroups() }),
  ({ groups }): ReadonlyMap<string, GroupPath> => {
    const paths = new Map<string, GroupPath>();
    addPaths(paths, groups, []);
    return paths;
  },
);

export default selectGroupPaths;
