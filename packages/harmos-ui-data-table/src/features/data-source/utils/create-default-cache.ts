import {
  type DataSourceCache,
  type GetRowsParams,
  type GetRowsResponse,
} from "../types";

const LIFETIME_MS = 5 * 60 * 1000;

/** Names a request. Two page sizes can share an answer, so only the range counts. */
function getCacheKey({ paginationModel: _model, ...params }: GetRowsParams) {
  return JSON.stringify(params);
}

/** Creates the cache of a table without `dataSourceCache`. It lives in memory. */
export default function createDefaultCache(): DataSourceCache {
  const entries = new Map<
    string,
    { response: GetRowsResponse; expiresAt: number }
  >();

  function removeExpired() {
    const now = Date.now();
    for (const [key, { expiresAt }] of entries) {
      if (expiresAt <= now) entries.delete(key);
    }
  }

  return {
    get(params) {
      removeExpired();
      return entries.get(getCacheKey(params))?.response ?? null;
    },
    set(params, response) {
      removeExpired();
      const expiresAt = Date.now() + LIFETIME_MS;
      entries.set(getCacheKey(params), { response, expiresAt });
    },
    clear: () => entries.clear(),
  };
}
