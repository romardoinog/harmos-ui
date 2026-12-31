import { type DataTableProps } from "../../../types/props";
import {
  type DataSourceCache,
  type GetRowsParams,
  type GetRowsResponse,
} from "../types";
import { END_OF_ROWS } from "./get-request-params";

/** Returns the smallest page size that a person can pick. */
function getChunkSize(props: DataTableProps, params: GetRowsParams): number {
  let size = params.paginationModel.pageSize;
  for (const option of props.pageSizeOptions ?? []) {
    const optionSize = typeof option === "number" ? option : option.value;
    if (optionSize > 0 && optionSize < size) size = optionSize;
  }
  return size;
}

/**
 * Splits a request into chunks, so another page size finds the same rows in the cache.
 *
 * @example
 * // 15 rows per page, and a choice of 7, 15 and 40
 * splitRequest(props, params) // → requests for 7, 7 and 1 rows
 */
function splitRequest(
  props: DataTableProps,
  params: GetRowsParams,
): ReadonlyArray<GetRowsParams> {
  const { start, end, groupKeys } = params;
  const size = getChunkSize(props, params);
  // Only the top level has pages.
  if (size <= 0 || end === END_OF_ROWS || groupKeys.length > 0) return [params];
  const chunks: Array<GetRowsParams> = [];
  for (let from = start; from <= end; from += size) {
    const to = Math.min(from + size - 1, end);
    chunks.push({ ...params, start: from, end: to });
  }
  return chunks;
}

/** Returns the cached answer of a request, or null if one of its chunks is missing. */
export function readCache(
  cache: DataSourceCache,
  props: DataTableProps,
  params: GetRowsParams,
): GetRowsResponse | null {
  const rows: Array<object> = [];
  let last: GetRowsResponse | null = null;
  for (const chunk of splitRequest(props, params)) {
    last = cache.get(chunk);
    if (last == null) return null;
    // One by one, because `push(...rows)` fails for a very long answer.
    for (const row of last.rows) rows.push(row);
  }
  return last == null ? null : { ...last, rows };
}

/** Stores the answer of a request in chunks. */
export function writeCache(
  cache: DataSourceCache,
  props: DataTableProps,
  params: GetRowsParams,
  response: GetRowsResponse,
): void {
  const chunks = splitRequest(props, params);
  for (let i = 0, len = chunks.length; i < len; i++) {
    const chunk = chunks[i];
    if (chunk == null) continue;
    const from = chunk.start - params.start;
    const isLast = i === len - 1;
    const rows = isLast
      ? response.rows.slice(from)
      : response.rows.slice(from, chunk.end - params.start + 1);
    const answer = { ...response, rows };
    // More rows follow this chunk. The cursor belongs to the end of the whole answer.
    if (!isLast && response.pageInfo != null) {
      const hasMore = response.rows.length > from + rows.length;
      answer.pageInfo = {
        hasNextPage: hasMore || response.pageInfo.hasNextPage,
      };
    }
    cache.set(chunk, answer);
  }
}
