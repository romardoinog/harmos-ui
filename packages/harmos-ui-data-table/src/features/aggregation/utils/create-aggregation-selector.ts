import createSelector from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import { type AggregationLookup } from "../types";
import getActiveAggregations from "./get-active-aggregations";
import getClientAggregation from "./get-client-aggregation";
import getServerAggregation from "./get-server-aggregation";
import { selectGroupsWithoutResult } from "./is-aggregated";

const NO_AGGREGATION: AggregationLookup = new Map();

function readInput(table: Table) {
  const { api, selectors, store } = table;
  const { aggregationRowsScope, disableAggregation, ...props } =
    store.getProps();
  const isPivotActive = api.isPivotActive();
  return {
    model: api.getAggregationModel(),
    isDisabled: disableAggregation === true && !isPivotActive,
    // Not `columns()`: a new width must not compute the results again.
    columns: selectors.sourceColumns(),
    rows: selectors.sourceRows(),
    tree: selectors.rowTree(),
    filteredIds:
      aggregationRowsScope === "all" ? null : selectors.filteredRowIds(),
    isPivotActive,
    aggregationFunctions: props.aggregationFunctions,
    // A new function can change the value of a formula while the rows stay the same.
    formulaFunctions: props.formulaFunctions,
    groupsWithoutResult: selectGroupsWithoutResult(table),
    dataSource: props.dataSource,
    serverAggregateRow: store.getState().serverAggregateRow,
  };
}

function mergeLookups(
  first: AggregationLookup,
  second: AggregationLookup,
): AggregationLookup {
  const merged = new Map(first);
  for (const [groupId, results] of second) {
    merged.set(groupId, { ...merged.get(groupId), ...results });
  }
  return merged;
}

/** Computes every function that does not care about the order of the rows. */
const selectUnordered = createSelector(
  readInput,
  ({ isDisabled, filteredIds, dataSource }, table) => {
    const active = isDisabled ? [] : getActiveAggregations(table);
    if (active.length === 0) return { ordered: [], lookup: NO_AGGREGATION };
    if (dataSource != null) {
      return { ordered: [], lookup: getServerAggregation(table, active) };
    }
    const ordered = active.filter((item) => item.definition.applySorting);
    const unordered = active.filter((item) => !item.definition.applySorting);
    const lookup = getClientAggregation(table, unordered, {
      filteredIds,
      listChildren: (node) => node.children ?? [],
    });
    return { ordered, lookup };
  },
);

/**
 * Creates the selector of the results. A sort can read a result, and a function with `applySorting`
 * needs the sort. So the sort first sees only the functions that need no order.
 */
export default function createAggregationSelector(
  table: Table,
): () => AggregationLookup {
  let isSorting = false;
  let hasSortReadResults = false;
  let retries = 0;

  function readSortedIds() {
    isSorting = true;
    hasSortReadResults = false;
    try {
      return table.selectors.sortedRowIds();
    } finally {
      isSorting = false;
    }
  }

  const selectOrdered = createSelector(
    ({ api, selectors, store }: Table) => ({
      unordered: selectUnordered(table),
      filteredIds: readInput(table).filteredIds,
      sortModel: api.getSortModel(),
      columns: selectors.sourceColumns(),
      disableChildrenSorting: store.getProps().disableChildrenSorting,
      sortingMode: store.getProps().sortingMode,
      retries,
    }),
    ({ unordered, filteredIds, sortModel, sortingMode }) => {
      const ranks = new Map<RowId, number>();
      for (const id of readSortedIds()) ranks.set(id, ranks.size);
      // A sort of groups reads the results. If it did not, it was already running and gave the
      // order of the app, so the next call must compute again.
      const canSort = sortModel.length > 0 && sortingMode !== "server";
      const { isNested } = table.selectors.rowTree();
      if (isNested && canSort && !hasSortReadResults) retries++;
      const rankOf = (id: RowId) => ranks.get(id) ?? 0;
      const ordered = getClientAggregation(table, unordered.ordered, {
        filteredIds,
        listChildren: ({ children }) =>
          (children ?? []).toSorted((a, b) => rankOf(a) - rankOf(b)),
      });
      return mergeLookups(unordered.lookup, ordered);
    },
  );

  return () => {
    const { ordered, lookup } = selectUnordered(table);
    if (isSorting) hasSortReadResults = true;
    return isSorting || ordered.length === 0 ? lookup : selectOrdered(table);
  };
}
