/** A page number, or a gap where pages are left out. */
export type PaginationItem = number | "start-gap" | "end-gap";

function getRange(from: number, to: number) {
  const pages: Array<number> = [];
  for (let page = from; page <= to; page++) pages.push(page);
  return pages;
}

/**
 * Returns the pages to show: some at each end, some around the current page, and a gap where
 * pages are left out. The number of items stays the same on every page, so the buttons do not
 * move under the pointer. A gap for one page would take as much room as the page, so the page
 * shows instead.
 *
 * @example
 * getPaginationItems({ page: 5, count: 10, siblingCount: 1, boundaryCount: 1 })
 * // → [1, "start-gap", 4, 5, 6, "end-gap", 10]
 */
export default function getPaginationItems({
  page,
  count,
  siblingCount,
  boundaryCount,
}: {
  page: number;
  count: number;
  siblingCount: number;
  boundaryCount: number;
}): ReadonlyArray<PaginationItem> {
  const innerCount = siblingCount * 2 + 1;
  // Both ends, the inner pages and two gaps.
  if (count <= boundaryCount * 2 + innerCount + 2) return getRange(1, count);

  // The inner pages leave one place at each side, for a gap or for the one page there.
  const firstInner = boundaryCount + 2;
  const lastInner = count - boundaryCount - 1;
  const start = Math.max(
    Math.min(page - siblingCount, lastInner - innerCount + 1),
    firstInner,
  );
  const end = start + innerCount - 1;
  return [
    ...getRange(1, boundaryCount),
    start > firstInner ? "start-gap" : boundaryCount + 1,
    ...getRange(start, end),
    end < lastInner ? "end-gap" : count - boundaryCount,
    ...getRange(count - boundaryCount + 1, count),
  ];
}
