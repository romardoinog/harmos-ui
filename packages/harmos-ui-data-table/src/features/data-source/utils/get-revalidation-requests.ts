import { type Table } from "../../../core/table";
import { type RowId } from "../../rows/types";
import { type LoadRequest } from "./create-branch-loader";
import getRenderedRanges from "./get-rendered-ranges";
import getRequestParams, { isLazy, type RowRange } from "./get-request-params";

/** Returns the parents whose rows show now, with their range in a list without pages. */
function getShownRanges(
  table: Table,
): Iterable<readonly [RowId, RowRange | null]> {
  if (isLazy(table)) return getRenderedRanges(table, { onlySkeletons: false });
  const { serverBranches } = table.store.getState();
  const parentIds = serverBranches == null ? [] : [...serverBranches.keys()];
  return parentIds.map((id) => [id, null] as const);
}

/** Lists the requests that ask again for the shown rows, without a sign of it in the table. */
export default function getRevalidationRequests(
  table: Table,
): ReadonlyArray<LoadRequest> {
  const { loadingBranches } = table.store.getState();
  const requests: Array<LoadRequest> = [];
  for (const [parentId, range] of getShownRanges(table)) {
    // A background request must not replace one that a person waits for.
    if (loadingBranches.has(parentId)) continue;
    requests.push({
      parentId,
      params: getRequestParams(table, parentId, range),
      isFill: range != null,
      skipCache: true,
      isBackground: true,
    });
  }
  return requests;
}
