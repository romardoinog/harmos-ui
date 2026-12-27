import { type Table } from "../../../core/table";
import { ROOT_ROW_ID, type RowId } from "../../rows/types";
import {
  type DataSourceCache,
  type GetRowsParams,
  type GetRowsResponse,
} from "../types";
import applyResponse, { type BranchRequest } from "./apply-response";
import { failLoading, startLoading } from "./branch-state";
import { readCache, writeCache } from "./cache-chunks";
import createDefaultCache from "./create-default-cache";

/** One request with the way it shows. */
export interface LoadRequest extends BranchRequest {
  /** Asks the server also if the cache has the answer. */
  skipCache?: boolean;
  /** Keeps the shown rows until the answer is there, also after a failure. */
  isBackground?: boolean;
}

/** Where the rows of an answer come from. */
export type AnswerSource = "server" | "cache";

/** Asks the server for rows, with the cache between them. */
export interface BranchLoader {
  /** Resolves with null if it changed no rows: after an error, or if a newer request replaced it. */
  load: (request: LoadRequest) => Promise<AnswerSource | null>;
  /** Lets no running request change the table. */
  cancelAll: () => void;
  clearCache: () => void;
  /** Clears the cache after an edit, and asks again for the rows that load now. */
  expireAnswers: () => void;
}

/** Whether the old rows go away while the new ones load. Only a flat table can keep them. */
function isClearing(table: Table, request: LoadRequest) {
  if (request.parentId !== ROOT_ROW_ID || request.isFill) return false;
  const { dataSourceKeepPreviousData } = table.store.getProps();
  const { isNested } = table.selectors.rowTree();
  return isNested || dataSourceKeepPreviousData !== true;
}

/** Connects the cache of the app, or the default one, with the requests. */
function createAnswerCache(table: Table) {
  const { getProps } = table.store;
  const defaultCache = createDefaultCache();
  let version = 0;

  function getCache(): DataSourceCache | null {
    const { dataSourceCache } = getProps();
    // `null` turns the cache off, so only a missing prop means the default one.
    return dataSourceCache === undefined ? defaultCache : dataSourceCache;
  }

  return {
    find(params: GetRowsParams) {
      const cache = getCache();
      return cache == null ? null : readCache(cache, getProps(), params);
    },
    /** Returns what stores the answer of a request that starts now. */
    prepareStore(params: GetRowsParams) {
      const cache = getCache();
      const startVersion = version;
      return (response: GetRowsResponse) => {
        // An answer from before a clear can be old.
        if (cache == null || startVersion !== version) return;
        writeCache(cache, getProps(), params, response);
      };
    },
    clear() {
      version++;
      getCache()?.clear();
    },
  };
}

/** Creates the loader of a table. For each parent, only the last request counts. */
export default function createBranchLoader(table: Table): BranchLoader {
  const { getProps } = table.store;
  const cache = createAnswerCache(table);
  const lastRequests = new Map<RowId, number>();
  let requestCount = 0;
  let editCount = 0;

  async function load(request: LoadRequest): Promise<AnswerSource | null> {
    const { parentId, params, isFill, isBackground = false } = request;
    const { dataSource } = getProps();
    if (dataSource == null) return null;
    const storeAnswer = cache.prepareStore(params);
    const startEditCount = editCount;
    requestCount++;
    const requestNumber = requestCount;
    lastRequests.set(parentId, requestNumber);
    const isLast = () => lastRequests.get(parentId) === requestNumber;

    let response = request.skipCache === true ? null : cache.find(params);
    const source: AnswerSource = response == null ? "server" : "cache";
    if (response == null) {
      if (!isBackground) {
        startLoading(table, parentId, isClearing(table, request));
      }
      try {
        response = await dataSource.getRows(params);
      } catch (cause) {
        if (!isLast()) return null;
        if (!isBackground) failLoading(table, parentId, cause, isFill);
        getProps().onDataSourceError?.({ type: "getRows", params, cause });
        return null;
      }
      storeAnswer(response);
      if (!isLast()) return null;
      // This answer can be older than the edit, and would bring the old row back.
      if (editCount !== startEditCount) {
        return load({ ...request, skipCache: true });
      }
    }
    applyResponse(table, request, response);
    return source;
  }

  return {
    load,
    cancelAll: () => lastRequests.clear(),
    clearCache: cache.clear,
    expireAnswers() {
      editCount++;
      cache.clear();
    },
  };
}
