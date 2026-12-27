import createSelector from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import { ROOT_ROW_ID, type RowId } from "../../rows/types";

/** The rows of every page. Only the rows of the top level count, and their children follow them. */
export interface PagedRows {
  ids: ReadonlyArray<RowId>;
  /** The index of each top-level row in `ids`. Null if every row is one. */
  starts: ReadonlyArray<number> | null;
  /** The number of top-level rows. */
  count: number;
  /** The index behind the last row that a page can hold. */
  end: number;
  /** The row with the values of the whole table. It shows on each page. */
  totals: ReadonlyArray<RowId>;
}

const selectPagedRows = createSelector(
  (table: Table) => ({
    ids: table.selectors.visibleRowIds(),
    tree: table.selectors.rowTree(),
  }),
  ({ ids, tree }): PagedRows => {
    const last = ids.at(-1);
    const lastNode = last === undefined ? null : tree.nodes.get(last);
    const hasTotals =
      lastNode?.type === "footer" && lastNode.parentId === ROOT_ROW_ID;
    const end = hasTotals ? ids.length - 1 : ids.length;
    const totals = ids.slice(end);
    if (!tree.isNested) return { ids, starts: null, count: end, end, totals };
    const starts: Array<number> = [];
    for (let index = 0; index < end; index++) {
      const id = ids[index];
      if (id !== undefined && tree.nodes.get(id)?.depth === 0) {
        starts.push(index);
      }
    }
    return { ids, starts, count: starts.length, end, totals };
  },
);

export default selectPagedRows;

/** Returns the rows of one page with the row of the totals. */
export function getPageRowIds(
  { ids, starts, end, totals }: PagedRows,
  page: number,
  pageSize: number,
): ReadonlyArray<RowId> {
  let from = page * pageSize;
  let to = from + pageSize;
  if (starts != null) {
    from = starts[from] ?? end;
    to = starts[to] ?? end;
  }
  if (from === 0 && to >= end) return ids;
  return [...ids.slice(from, Math.min(to, end)), ...totals];
}
