import { type RowId } from "../../rows/types";
import { type ServerBranch } from "../types";
import { type RowRange } from "./get-request-params";

/** Loaded rows with the place that they take in a list without pages. */
export interface BranchPart extends RowRange {
  rowIds: ReadonlyArray<RowId>;
  /** The number of rows on the server, or -1 if it is unknown. */
  rowCount: number;
  /** The server said that nothing follows. */
  isLast: boolean;
}

/** Puts the rows between the rows before and after them. A moved row leaves its old place. */
function appendRows(
  previous: ServerBranch["rowIds"],
  { start, end, rowIds, isLast }: BranchPart,
): ServerBranch {
  const newIds = new Set<RowId | null>(rowIds);
  const isOther = (id: RowId | null) => !newIds.has(id);
  const next = [
    ...previous.slice(0, start).filter(isOther),
    ...rowIds,
    ...previous.slice(end + 1).filter(isOther),
  ];
  // An answer that adds no row is the end of the list, so its number of rows is now known.
  const isAtEnd = start >= previous.length;
  const isComplete = isAtEnd && (isLast || next.length <= previous.length);
  return { rowIds: next, rowCount: isComplete ? next.length : -1 };
}

/**
 * Returns the list of a parent after a part of it arrived. With a known number of rows, null
 * holds the place of each row that is not loaded yet.
 */
export default function getFilledBranch(
  previous: ServerBranch["rowIds"],
  part: BranchPart,
): ServerBranch {
  const { start, rowIds, rowCount } = part;
  if (rowCount < 0) return appendRows(previous, part);
  const newIds = new Set<RowId>(rowIds);
  const next: Array<RowId | null> = [];
  for (let index = 0; index < rowCount; index++) {
    const previousId = previous[index] ?? null;
    const isMoved = previousId != null && newIds.has(previousId);
    next.push(isMoved ? null : previousId);
  }
  // Apart from the loop above, because a list can have a million places and an answer has few.
  for (let i = 0, len = rowIds.length; i < len; i++) {
    const index = start + i;
    if (index < rowCount) next[index] = rowIds[i] ?? null;
  }
  return { rowIds: next, rowCount };
}
