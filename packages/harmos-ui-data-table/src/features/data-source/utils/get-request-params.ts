import { type Table } from "../../../core/table";
import { type PaginationModel } from "../../pagination/types";
import { type PivotModel } from "../../pivoting/types";
import { ROOT_ROW_ID, type RowId } from "../../rows/types";
import { type GetRowsParams } from "../types";

/** The `end` of a request for every row, while nobody knows their number. */
export const END_OF_ROWS = Number.MAX_SAFE_INTEGER;

/** The size of one request of a list without pages that has no page size. */
const LAZY_PAGE_SIZE = 100;

/** The range of rows to ask for. */
export interface RowRange {
  start: number;
  end: number;
}

function isShown({ hidden }: { hidden?: boolean }) {
  return hidden !== true;
}

function getShownPivotModel({ rows, columns, values }: PivotModel): PivotModel {
  return {
    rows: rows.filter(isShown),
    columns: columns.filter(isShown),
    values: values.filter(isShown),
  };
}

/** Whether the table loads its rows while a person scrolls. */
export function isLazy(table: Table): boolean {
  return table.store.getProps().lazyLoading === true;
}

/** Returns the number of rows of one request. -1 asks for all of them. */
export function getRequestSize(table: Table): number {
  const { pageSize } = table.api.getPaginationModel();
  if (isLazy(table)) return pageSize > 0 ? pageSize : LAZY_PAGE_SIZE;
  return table.store.getProps().pagination === false ? -1 : pageSize;
}

/** Returns the keys of the open groups from the top level to a parent. */
function getGroupKeys(table: Table, parentId: RowId): ReadonlyArray<string> {
  const { nodes } = table.selectors.rowTree();
  const { serverGroupKeys } = table.store.getState();
  const keys: Array<string> = [];
  let node = nodes.get(parentId) ?? null;
  while (node?.parentId != null) {
    // Without `getGroupKey`, the id is the only name of a group.
    keys.unshift(serverGroupKeys.get(node.id) ?? String(node.id));
    node = nodes.get(node.parentId) ?? null;
  }
  return keys;
}

function getPage(
  table: Table,
  parentId: RowId,
  range: RowRange | null,
): RowRange & { paginationModel: PaginationModel } {
  const size = getRequestSize(table);
  if (isLazy(table)) {
    const { start, end } = range ?? { start: 0, end: size - 1 };
    const page = Math.floor(start / size);
    return { start, end, paginationModel: { page, pageSize: size } };
  }
  // Only the top level has pages, so a group gets all its rows.
  if (parentId !== ROOT_ROW_ID || size <= 0) {
    const paginationModel = { page: 0, pageSize: -1 };
    return { start: 0, end: END_OF_ROWS, paginationModel };
  }
  const paginationModel = table.api.getPaginationModel();
  const start = paginationModel.page * size;
  return { start, end: start + size - 1, paginationModel };
}

/** Builds the request for the rows of a parent from the state of the table. */
export default function getRequestParams(
  table: Table,
  parentId: RowId,
  range: RowRange | null = null,
): GetRowsParams {
  const { api, store } = table;
  const { treeData, disableAggregation } = store.getProps();
  const isPivotActive = api.isPivotActive();
  const isTreeData = treeData === true && !isPivotActive;
  // The columns of a pivot come from the answer, so they cannot be part of the question.
  const hasModel = !isPivotActive && disableAggregation !== true;
  return {
    sortModel: api.getSortModel(),
    filterModel: api.getFilterModel(),
    ...getPage(table, parentId, range),
    groupKeys: getGroupKeys(table, parentId),
    groupFields: isTreeData ? [] : api.getRowGroupingModel(),
    aggregationModel: hasModel ? api.getAggregationModel() : {},
    pivotModel: isPivotActive ? getShownPivotModel(api.getPivotModel()) : null,
  };
}
