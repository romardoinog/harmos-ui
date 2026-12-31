import createSelector, { markPartialRead } from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import { ROOT_ROW_ID, type RowId, type RowTree } from "../../rows/types";
import createGroupingSettings from "../../tree/utils/create-grouping-settings";
import { type SortModel } from "../types";
import getSortedSiblings from "./get-sorted-siblings";

const NO_SORT: SortModel = [];

/** What the sort reads from a grouping column. */
const selectGroupingSettings = createGroupingSettings([
  "type",
  "leafField",
  "mainGroupingCriteria",
  "valueGetter",
  "sortComparator",
  "getSortComparator",
]);

type SortSiblings = (
  ids: ReadonlyArray<RowId>,
  depth: number,
) => ReadonlyArray<RowId>;

/** Lists each row in front of its children. */
function listTree(
  tree: RowTree,
  sortSiblings: SortSiblings,
): ReadonlyArray<RowId> {
  const topIds = tree.nodes.get(ROOT_ROW_ID)?.children ?? [];
  if (!tree.isNested) return sortSiblings(topIds, 0);
  const ids: Array<RowId> = [];
  function addSiblings(siblings: ReadonlyArray<RowId>, depth: number) {
    for (const id of sortSiblings(siblings, depth)) {
      ids.push(id);
      const children = tree.nodes.get(id)?.children ?? null;
      if (children != null) addSiblings(children, depth + 1);
    }
  }
  addSiblings(topIds, 0);
  return ids;
}

const selectGivenOrder = createSelector(
  (table: Table) => ({ tree: table.selectors.rowTree() }),
  ({ tree }) => listTree(tree, (ids) => ids),
);

/** Returns the sort that the table runs itself. It is empty if a server sorts. */
function getOwnSortModel(table: Table): SortModel {
  const { sortingMode, dataSource } = table.store.getProps();
  if (sortingMode === "server" || dataSource != null) return NO_SORT;
  return table.api.getSortModel();
}

/** Whether the sort can read an aggregation. */
function hasGroups({ api, selectors }: Table) {
  return selectors.rowTree().isNested || api.isPivotActive();
}

const selectSortedOrder = createSelector(
  (table: Table) => {
    const { selectors, store } = table;
    const tree = selectors.rowTree();
    const { disableChildrenSorting, formulaFunctions } = store.getProps();
    const isGrouped = hasGroups(table);
    return {
      tree,
      sortModel: getOwnSortModel(table),
      rows: selectors.sourceRows(),
      // `columns` would run the sort again each time that a person drags the edge of a column.
      sourceColumns: selectors.sourceColumns(),
      // A new function can change the value of a formula while the rows stay the same.
      formulaFunctions,
      aggregation: isGrouped ? selectors.aggregation() : null,
      groupingSettings: isGrouped ? selectGroupingSettings(table) : null,
      onlyTopLevel: disableChildrenSorting === true,
    };
  },
  ({ tree, sortModel, onlyTopLevel }, table, last): ReadonlyArray<RowId> => {
    // The result of a tree lists the rows of all levels, so only a flat list can start from it.
    const lastOrder = tree.isNested ? null : (last?.result ?? null);
    return listTree(tree, (ids, depth) => {
      if (onlyTopLevel && depth > 0) return ids;
      return getSortedSiblings(table, ids, sortModel, lastOrder);
    });
  },
);

const sortingTables = new WeakSet<Table>();
const aggregatingTables = new WeakSet<Table>();

/**
 * Runs the aggregation before the sort. Some results need the order. If the sort started first, they
 * would be unfinished, and each read of the order would sort again.
 */
function runAggregation(table: Table) {
  // A `valueGetter` that reads the order comes back here while the aggregation still runs.
  if (aggregatingTables.has(table) || !hasGroups(table)) return;
  aggregatingTables.add(table);
  try {
    table.selectors.aggregation();
  } finally {
    aggregatingTables.delete(table);
  }
}

/**
 * Returns every row in the order of the sort, each parent in front of its children. A formula can
 * read the order while the sort reads the formula. It then gets the order of the app.
 */
export default function selectSortedRowIds(table: Table): ReadonlyArray<RowId> {
  if (sortingTables.has(table)) {
    markPartialRead();
    return selectGivenOrder(table);
  }
  if (getOwnSortModel(table).length === 0) return selectGivenOrder(table);
  runAggregation(table);
  sortingTables.add(table);
  try {
    return selectSortedOrder(table);
  } finally {
    sortingTables.delete(table);
  }
}
