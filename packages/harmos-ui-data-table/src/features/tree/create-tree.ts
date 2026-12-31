import createSelector from "../../core/create-selector";
import { type FeaturePart } from "../../core/feature";
import { type InitialStateInput, type Table } from "../../core/table";
import { type TreeApi, type TreeState } from "./types";
import createExpansion from "./utils/create-expansion";
import createGrouping from "./utils/create-grouping";
import getRowGroupChildren from "./utils/get-row-group-children";
import getVisibleRowIds from "./utils/get-visible-row-ids";
import selectRowTree from "./utils/select-row-tree";

/** Returns the state of the groups from the initial state. */
export function getTreeInitialState(input: InitialStateInput): TreeState {
  return {
    rowGroupingModel: input.initialState.rowGrouping?.model ?? [],
    expansion: new Map(),
  };
}

/** Creates the tree data and the row grouping, with the groups that are open. */
export default function createTree(
  table: Table,
): FeaturePart<TreeApi, "rowTree" | "visibleRowIds"> {
  const { getState, getProps } = table.store;
  const expansion = createExpansion(table);

  const selectVisibleRowIds = createSelector(
    ({ selectors }: Table) => {
      const { defaultGroupingExpansionDepth, isGroupExpandedByDefault } =
        getProps();
      return {
        tree: selectors.rowTree(),
        filteredIds: selectors.filteredRowIds(),
        aggregation: selectors.aggregation(),
        sortedIds: selectors.sortedRowIds(),
        // The three values that `isExpanded` reads.
        expansion: getState().expansion,
        defaultGroupingExpansionDepth,
        isGroupExpandedByDefault,
      };
    },
    ({ tree, filteredIds, aggregation, sortedIds }) =>
      getVisibleRowIds({
        tree,
        filteredIds,
        aggregation,
        sortedIds,
        isExpanded: expansion.isExpanded,
      }),
  );

  return {
    api: {
      ...createGrouping(table),
      isRowExpanded(id) {
        const node = table.selectors.rowTree().nodes.get(id);
        return node != null && expansion.isExpanded(node);
      },
      setRowChildrenExpansion: expansion.setExpanded,
      expandAllRows: () => expansion.setAllExpanded(true),
      collapseAllRows: () => expansion.setAllExpanded(false),
      getRowGroupChildren: (params) => getRowGroupChildren(table, params),
    },
    selectors: {
      rowTree: () => selectRowTree(table),
      visibleRowIds: () => selectVisibleRowIds(table),
    },
  };
}
