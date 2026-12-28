import createSelector from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import getCellText from "../../../core/utils/get-cell-text";
import {
  type RowGroupingKey,
  type RowId,
  type RowNode,
  type RowTree,
} from "../../rows/types";
import addFooterNodes from "./add-footer-nodes";
import getGroupedRowTree, { type GroupingLevel } from "./get-grouped-row-tree";
import getPathRowTree from "./get-path-row-tree";
import getServerRowTree, { type SkeletonNodes } from "./get-server-row-tree";

/** Reads the key that puts a row in a group. */
function readGroupingKey(
  table: Table,
  id: RowId,
  row: object,
  field: string,
): RowGroupingKey {
  const raw: unknown = Reflect.get(row, field);
  const column = table.selectors.columns().byField.get(field) ?? null;
  let value = raw;
  if (column?.groupingValueGetter != null) {
    return column.groupingValueGetter(raw, row, column) ?? null;
  }
  // The rows of an active pivot hold their keys, and the table then has no such column.
  if (column != null) value = table.api.getCellValue(id, field);
  if (value == null) return null;
  if (value instanceof Date && column?.type === "date") {
    // The cells show no time, so all rows of one day belong to one group.
    const day = new Date(value);
    day.setHours(0, 0, 0, 0);
    return day;
  }
  if (typeof value === "string" || typeof value === "number") return value;
  if (typeof value === "boolean" || value instanceof Date) return value;
  if (column == null) return String(value);
  return getCellText(table, id, column, { row, value, aggregation: null });
}

/** Builds the tree of the rows that the app gave. */
function getClientTree(
  table: Table,
  rows: ReadonlyMap<RowId, object>,
  groupFields: ReadonlyArray<string>,
): RowTree {
  const { treeData, getTreeDataPath } = table.store.getProps();
  if (treeData === true && !table.api.isPivotActive()) {
    if (getTreeDataPath == null) {
      throw new Error("`treeData` needs `getTreeDataPath`.");
    }
    return getPathRowTree(rows, getTreeDataPath);
  }
  const levels: Array<GroupingLevel> = [];
  for (const field of groupFields) {
    levels.push({
      field,
      readKey: (id, row) => readGroupingKey(table, id, row, field),
    });
  }
  return getGroupedRowTree(rows, levels);
}

const skeletonNodes = new WeakMap<Table, SkeletonNodes>();

function getSkeletonNodes(table: Table): SkeletonNodes {
  const known = skeletonNodes.get(table);
  if (known != null) return known;
  const nodes: SkeletonNodes = new Map();
  skeletonNodes.set(table, nodes);
  return nodes;
}

const selectBaseTree = createSelector(
  (table: Table) => {
    const { treeData, getTreeDataPath, dataSource, formulaFunctions } =
      table.store.getProps();
    const { serverBranches, serverGroupKeys } = table.store.getState();
    return {
      rows: table.selectors.sourceRows(),
      // Not `columns()`: a new width must not build the groups again.
      columns: table.selectors.sourceColumns(),
      groupFields: table.api.getRowGroupingModel(),
      // The key of a group can be the value of a formula, which a new function changes.
      formulaFunctions,
      isPivotActive: table.api.isPivotActive(),
      treeData,
      getTreeDataPath,
      dataSource,
      serverBranches,
      serverGroupKeys,
    };
  },
  (input, table): RowTree => {
    const { rows, groupFields, isPivotActive, treeData } = input;
    // The last field of a pivot makes the rows, so its groups never open.
    const openFields = isPivotActive ? groupFields.slice(0, -1) : groupFields;
    const isTreeData = treeData === true && !isPivotActive;
    if (input.serverBranches != null) {
      return getServerRowTree({
        branches: input.serverBranches,
        rows,
        groupKeys: input.serverGroupKeys,
        getChildrenCount: (row) =>
          input.dataSource?.getChildrenCount?.(row) ?? 0,
        groupFields: isTreeData ? null : openFields,
        skeletons: getSkeletonNodes(table),
      });
    }
    const tree = getClientTree(table, rows, groupFields);
    if (!isPivotActive) return tree;
    return {
      nodes: tree.nodes,
      maxDepth: openFields.length,
      isNested: openFields.length > 0,
    };
  },
);

/** Returns every row with its place in the tree, also the footers. */
const selectRowTree = createSelector(
  (table: Table) => {
    const { getAggregationPosition, disableAggregation } =
      table.store.getProps();
    return {
      tree: selectBaseTree(table),
      aggregationModel: table.api.getAggregationModel(),
      isPivotActive: table.api.isPivotActive(),
      getAggregationPosition,
      disableAggregation,
    };
  },
  (input, _table, last): RowTree => {
    const { tree, aggregationModel, isPivotActive } = input;
    const isDisabled = !isPivotActive && input.disableAggregation === true;
    if (isDisabled || Object.keys(aggregationModel).length === 0) return tree;

    const getPosition = isPivotActive ? null : input.getAggregationPosition;
    function hasFooter(node: RowNode) {
      const isRoot = node.parentId == null;
      if (getPosition == null) return isRoot;
      return getPosition(isRoot ? null : node) === "footer";
    }
    // An inline `getAggregationPosition` is a new function on each render of the app.
    const lastTree = last?.input.tree === tree ? last.result : null;
    return addFooterNodes(tree, hasFooter, lastTree);
  },
);

export default selectRowTree;
