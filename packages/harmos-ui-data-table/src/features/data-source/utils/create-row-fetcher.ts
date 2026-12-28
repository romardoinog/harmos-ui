import { type Table } from "../../../core/table";
import { ROOT_ROW_ID, type RowId } from "../../rows/types";
import { type DataSourceApi } from "../types";
import { dropChildBranches } from "./branch-state";
import createBranchLoader, {
  type BranchLoader,
  type LoadRequest,
} from "./create-branch-loader";
import createLazyLoading, { type LazyLoading } from "./create-lazy-loading";
import getRequestParams, { isLazy } from "./get-request-params";
import getRevalidationRequests from "./get-revalidation-requests";

/** Decides which rows to ask for, and asks for them. */
export interface RowFetcher extends Omit<BranchLoader, "load" | "cancelUnder"> {
  fetchRows: DataSourceApi["dataSource"]["fetchRows"];
  /** Loads the rows of an open group that has none yet. */
  openGroup: (id: RowId) => Promise<void>;
  /** Loads the top level again, and forgets the rows under it. */
  reload: () => void;
  /** Asks again for the shown rows without a sign of it. */
  revalidate: () => void;
  lazyLoading: LazyLoading;
  /** Lets no answer ask for more rows while the table is not on the page. */
  stop: () => void;
  /** Loads what the answers since `stop` did not ask for. */
  resume: () => void;
}

/** Lists the groups directly under a parent that are open, also the ones that start open. */
function getOpenChildren(table: Table, parentId: RowId): ReadonlyArray<RowId> {
  const { nodes, isNested } = table.selectors.rowTree();
  if (!isNested) return [];
  const children = nodes.get(parentId)?.children ?? [];
  return children.filter((id) => table.api.isRowExpanded(id));
}

/** Forgets every row under the top level, and the signs of the requests for them. */
function forgetChildren(table: Table) {
  const { getState, setState, batch } = table.store;
  const loadingBranches = new Set<RowId>();
  // A new source loads from the start. Without the sign, the table would look empty for a moment,
  // and the pages would leave the page that the app just opened.
  if (getState().loadingBranches.has(ROOT_ROW_ID)) {
    loadingBranches.add(ROOT_ROW_ID);
  }
  batch(() => {
    setState({ loadingBranches });
    dropChildBranches(table, ROOT_ROW_ID);
  });
}

/** Closes the groups under a parent and forgets their rows. */
function closeChildren(table: Table, parentId: RowId) {
  const { nodes } = table.selectors.rowTree();
  table.store.batch(() => {
    for (const id of nodes.get(parentId)?.children ?? []) {
      table.api.setRowChildrenExpansion(id, false);
    }
    dropChildBranches(table, parentId);
  });
}

/** Creates what loads the rows of one parent, and then the rows of its open groups. */
function createParentLoader(
  table: Table,
  { load, cancelUnder }: BranchLoader,
  parts: { getLazyLoading: () => LazyLoading; isStopped: () => boolean },
) {
  const { getState, getProps } = table.store;

  async function openGroup(id: RowId) {
    const { serverBranches, loadingBranches } = getState();
    if (serverBranches?.has(id) !== false || loadingBranches.has(id)) return;
    await fetchRows(id);
  }

  /** Loads rows, and then the rows of the groups among them that are open. */
  async function loadWithChildren(request: LoadRequest) {
    const lazyLoading = parts.getLazyLoading();
    const noteAnswer = lazyLoading.watchRequest(request);
    const source = await load(request);
    if (source == null || parts.isStopped()) return;
    noteAnswer(source);
    lazyLoading.loadSkeletons();
    await openChildren(request.parentId);
  }

  async function openChildren(parentId: RowId) {
    await Promise.all(getOpenChildren(table, parentId).map(openGroup));
  }

  const fetchRows: RowFetcher["fetchRows"] = async (
    parentId = ROOT_ROW_ID,
    {
      skipCache = false,
      keepChildrenExpanded = true,
      keepRows = false,
      ...overrides
    } = {},
  ) => {
    if (getProps().dataSource == null) return;
    if (!table.selectors.rowTree().nodes.has(parentId)) return;
    if (!keepChildrenExpanded) {
      // First, because closing drops the rows that tell which groups stand under the parent.
      cancelUnder(parentId);
      closeChildren(table, parentId);
    }
    const params = { ...getRequestParams(table, parentId), ...overrides };
    // A request from place 0 starts the list again, unless the caller asks to keep its rows.
    const isFill = isLazy(table) && (keepRows || params.start > 0);
    await loadWithChildren({ parentId, params, isFill, skipCache });
  };

  return { openGroup, openChildren, loadWithChildren, fetchRows };
}

/** Creates the requests of a table for its pages, its groups and its scroll position. */
export default function createRowFetcher(table: Table): RowFetcher {
  let isStopped = false;
  const loader = createBranchLoader(table, () => isStopped);
  const { openGroup, openChildren, loadWithChildren, fetchRows } =
    createParentLoader(table, loader, {
      getLazyLoading: () => lazyLoading,
      isStopped: () => isStopped,
    });

  function reloadRows(skipCache: boolean) {
    loader.cancelAll();
    forgetChildren(table);
    void fetchRows(ROOT_ROW_ID, { skipCache });
  }

  function revalidate() {
    for (const request of getRevalidationRequests(table)) {
      void loadWithChildren(request);
    }
  }

  const lazyLoading = createLazyLoading(table, {
    loadRange(parentId, range, skipCache) {
      const params = getRequestParams(table, parentId, range);
      return loadWithChildren({ parentId, params, isFill: true, skipCache });
    },
    // The app reported another number of rows, so the old answers no longer fit.
    reload: () => reloadRows(true),
  });
  return {
    cancelAll: loader.cancelAll,
    clearCache: loader.clearCache,
    expireAnswers: loader.expireAnswers,
    fetchRows,
    openGroup,
    reload: () => reloadRows(false),
    revalidate,
    lazyLoading,
    stop() {
      isStopped = true;
      lazyLoading.stop();
    },
    resume() {
      if (!isStopped) return;
      isStopped = false;
      const { serverBranches } = table.store.getState();
      // The answer of the first request, which still runs, asks for the rest itself.
      if (serverBranches?.has(ROOT_ROW_ID) !== true) return;
      lazyLoading.loadSkeletons();
      for (const id of serverBranches.keys()) void openChildren(id);
    },
  };
}
