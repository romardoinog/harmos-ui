import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import { getRequestSize, type RowRange } from "./get-request-params";

/**
 * Returns the whole pages that hold the rows of the render range, per parent. A fast scroll over
 * several pages gives one wide range, so it needs only one request.
 */
export default function getRenderedRanges(
  table: Table,
  options: { onlySkeletons: boolean },
): ReadonlyMap<RowId, RowRange> {
  const { nodes } = table.selectors.rowTree();
  const { firstRowIndex, lastRowIndex } = table.selectors.renderRange();
  const pageRowIds = table.selectors.pageRowIds();
  // The first and the last row of each parent, by id.
  const edges = new Map<RowId, { firstId: RowId; lastId: RowId }>();
  for (let index = firstRowIndex; index < lastRowIndex; index++) {
    const id = pageRowIds[index];
    const node = id === undefined ? null : (nodes.get(id) ?? null);
    if (node?.parentId == null || node.type === "footer") continue;
    if (options.onlySkeletons && node.type !== "skeleton") continue;
    const edge = edges.get(node.parentId);
    if (edge != null) edge.lastId = node.id;
    else edges.set(node.parentId, { firstId: node.id, lastId: node.id });
  }

  const size = getRequestSize(table);
  const { serverBranches } = table.store.getState();
  const ranges = new Map<RowId, RowRange>();
  for (const [parentId, { firstId, lastId }] of edges) {
    const children = nodes.get(parentId)?.children ?? [];
    const firstPage = Math.floor(children.indexOf(firstId) / size);
    const lastPage = Math.floor(children.indexOf(lastId) / size);
    const count = serverBranches?.get(parentId)?.rowIds.length ?? 0;
    ranges.set(parentId, {
      start: firstPage * size,
      end: Math.min((lastPage + 1) * size, count) - 1,
    });
  }
  return ranges;
}
