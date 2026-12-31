import createSelector from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import { type RowId, type RowNode } from "../../rows/types";

const NO_GROUPS: ReadonlySet<RowId> = new Set();

/**
 * Lists the groups that the app leaves without a result. The set stays the same object while it
 * holds the same groups, because an inline `getAggregationPosition` is new on each render.
 */
export const selectGroupsWithoutResult = createSelector(
  (table: Table) => {
    const { api, selectors, store } = table;
    const isUsed =
      !api.isPivotActive() && Object.keys(api.getAggregationModel()).length > 0;
    return {
      getPosition: isUsed ? store.getProps().getAggregationPosition : null,
      tree: selectors.rowTree(),
    };
  },
  ({ getPosition, tree }, _table, last): ReadonlySet<RowId> => {
    if (getPosition == null) return NO_GROUPS;
    const known = last?.result ?? NO_GROUPS;
    const ids = new Set<RowId>();
    let hasNew = false;
    for (const node of tree.nodes.values()) {
      if (node.type !== "group") continue;
      // The app gets null for the whole table.
      const group = node.parentId == null ? null : node;
      if (getPosition(group) != null) continue;
      ids.add(node.id);
      if (!known.has(node.id)) hasNew = true;
    }
    return hasNew || ids.size !== known.size ? ids : known;
  },
);

/** Whether a group shows a result. The app can leave a group out, except in an active pivot. */
export default function isAggregated(table: Table, node: RowNode): boolean {
  return !selectGroupsWithoutResult(table).has(node.id);
}
