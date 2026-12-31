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
  /**
   * Resolves with null if it changed no rows: after an error, if a newer request replaced it, or if
   * a background request finds another one that still runs.
   */
  load: (request: LoadRequest) => Promise<AnswerSource | null>;
  /** Lets no running request change the table. */
  cancelAll: () => void;
  /** Lets no running request for the groups under a parent change the table. */
  cancelUnder: (parentId: RowId) => void;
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

/** Whether the rows of `id` stand somewhere under a parent. */
function isUnder({ selectors }: Table, id: RowId, parentId: RowId) {
  if (parentId === ROOT_ROW_ID) return id !== ROOT_ROW_ID;
  const { nodes } = selectors.rowTree();
  let node = nodes.get(id) ?? null;
  while (node?.parentId != null) {
    if (node.parentId === parentId) return true;
    node = nodes.get(node.parentId) ?? null;
  }
  return false;
}

/** Ends a request after an error of the server, or of an answer that the table cannot show. */
function failRequest(
  table: Table,
  { parentId, params, isFill, isBackground = false }: LoadRequest,
  cause: unknown,
  { hasAnswer, isSilent }: { hasAnswer: boolean; isSilent: boolean },
) {
  if (!isBackground) failLoading(table, parentId, cause, isFill);
  if (isSilent) return;
  const { onDataSourceError } = table.store.getProps();
  if (onDataSourceError != null) {
    onDataSourceError({ type: "getRows", params, cause });
  } else if (isBackground || hasAnswer) {
    // The table shows a failed request, but not a background one or what is wrong with an answer.
    console.error(cause);
  }
}

/**
 * Returns what to ask for again after an edit. If the edit deleted rows, a request for the rows after
 * the last one must start earlier, because these rows moved up on the server too.
 */
function getRepeatedParams(
  { store }: Table,
  { parentId, params, isFill }: LoadRequest,
): GetRowsParams {
  // With pages, the list holds one page, and its length says nothing about the place of another.
  if (!isFill) return params;
  const branch = store.getState().serverBranches?.get(parentId) ?? null;
  // With a known number of rows, a skeleton stands in each gap and loads its row.
  if (branch == null || branch.rowCount !== -1) return params;
  const start = branch.rowIds.length;
  if (params.start <= start) return params;
  const { pageSize } = params.paginationModel;
  return {
    ...params,
    start,
    end: params.end - (params.start - start),
    paginationModel: { page: Math.floor(start / pageSize), pageSize },
  };
}

/** Tracks the requests of a table until they end, and aborts the ones it no longer needs. */
function createRunningRequests(table: Table) {
  /** The last request of each parent. */
  const lastRequests = new Map<RowId, { isBackground: boolean }>();
  /**
   * The parent of each request that waits for the server, by what aborts the request. A parent can
   * have several, because a fill does not abort the request that it replaces.
   */
  const controllers = new Map<AbortController, RowId>();

  function abort(isMatch: (parentId: RowId) => boolean) {
    // A copy, because a listener of the app can start a request, which must go on.
    for (const [controller, parentId] of [...controllers]) {
      if (!isMatch(parentId)) continue;
      controllers.delete(controller);
      controller.abort();
    }
  }

  return {
    isRefreshing: (parentId: RowId) =>
      lastRequests.get(parentId)?.isBackground === true,
    /** Makes a request the last one of its parent. */
    start({ parentId, isFill, isBackground = false }: LoadRequest) {
      const own = { isBackground };
      const isLast = () => lastRequests.get(parentId) === own;
      lastRequests.set(parentId, own);
      // The list still needs the range that a fill replaces, and its answer goes to the cache.
      if (!isFill) abort((id) => id === parentId);
      return {
        isLast,
        /** Asks the server with a signal, which can abort until the server answers. */
        async ask<Answer>(send: (signal: AbortSignal) => Promise<Answer>) {
          const controller = new AbortController();
          controllers.set(controller, parentId);
          try {
            return await send(controller.signal);
          } finally {
            controllers.delete(controller);
          }
        },
        end() {
          if (isLast()) lastRequests.delete(parentId);
        },
      };
    },
    cancelAll() {
      lastRequests.clear();
      abort(() => true);
    },
    cancelUnder(parentId: RowId) {
      const { getState, setState } = table.store;
      const loadingBranches = new Set(getState().loadingBranches);
      for (const id of lastRequests.keys()) {
        if (!isUnder(table, id, parentId)) continue;
        lastRequests.delete(id);
        loadingBranches.delete(id);
      }
      setState({ loadingBranches });
      abort((id) => isUnder(table, id, parentId));
    },
  };
}

/**
 * Creates the loader of a table. For each parent, only the last request counts. While `isStopped`
 * is true, an error is not reported, because the table left the page.
 */
export default function createBranchLoader(
  table: Table,
  isStopped: () => boolean,
): BranchLoader {
  const cache = createAnswerCache(table);
  const requests = createRunningRequests(table);
  let editCount = 0;

  async function load(request: LoadRequest): Promise<AnswerSource | null> {
    const { parentId, params, isBackground = false } = request;
    const { dataSource } = table.store.getProps();
    const isRefreshing = requests.isRefreshing(parentId);
    // Else no answer would show from a server that is slower than the interval.
    if (dataSource == null || (isBackground && isRefreshing)) return null;
    const storeAnswer = cache.prepareStore(params);
    const startEditCount = editCount;
    const own = requests.start(request);
    let response: GetRowsResponse | null = null;
    try {
      if (request.skipCache !== true) response = cache.find(params);
      if (response != null) {
        applyResponse(table, request, response);
        return "cache";
      }
      if (!isBackground) {
        startLoading(table, parentId, isClearing(table, request));
      }
      response = await own.ask((signal) =>
        dataSource.getRows(params, { signal }),
      );
      if (!own.isLast()) {
        storeAnswer(response);
        return null;
      }
      // This answer can be older than the edit, and would bring the old row back.
      if (editCount !== startEditCount) {
        own.end();
        const nextParams = getRepeatedParams(table, request);
        return load({ ...request, params: nextParams, skipCache: true });
      }
      applyResponse(table, request, response);
      // After the table took it, so that the cache keeps no answer that fails.
      storeAnswer(response);
      return "server";
    } catch (cause) {
      const signs = { hasAnswer: response != null, isSilent: isStopped() };
      if (own.isLast()) failRequest(table, request, cause, signs);
      return null;
    } finally {
      own.end();
    }
  }

  return {
    load,
    cancelAll: requests.cancelAll,
    cancelUnder: requests.cancelUnder,
    clearCache: cache.clear,
    expireAnswers() {
      editCount++;
      cache.clear();
    },
  };
}
