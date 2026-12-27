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
export interface RowFetcher extends Omit<BranchLoader, "load"> {
  fetchRows: DataSourceApi["dataSource"]["fetchRows"];
  /** Loads the rows of an open group that has none yet. */
  openGroup: (id: RowId) => Promise<void>;
  /** Loads the top level again, and forgets the rows under it. */
  reload: () => void;
  /** Asks again for the shown rows without a sign of it. */
  revalidate: () => void;
  lazyLoading: LazyLoading;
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
  table.store.batch(() => {
    table.store.setState({ loadingBranches: new Set() });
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

/** Creates the requests of a table for its pages, its groups and its scroll position. */
export default function createRowFetcher(table: Table): RowFetcher {
  const { getState, getProps } = table.store;
  const { load, ...loader } = createBranchLoader(table);

  async function openGroup(id: RowId) {
    const { serverBranches, loadingBranches } = getState();
    if (serverBranches?.has(id) !== false || loadingBranches.has(id)) return;
    await fetchRows(id);
  }

  /** Loads rows, and then the rows of the groups among them that are open. */
  async function loadWithChildren(request: LoadRequest) {
    const noteAnswer = lazyLoading.watchRequest(request);
    const source = await load(request);
    if (source == null) return;
    noteAnswer(source);
    lazyLoading.loadSkeletons();
    const openIds = getOpenChildren(table, request.parentId);
    await Promise.all(openIds.map(openGroup));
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
    if (!keepChildrenExpanded) closeChildren(table, parentId);
    const params = { ...getRequestParams(table, parentId), ...overrides };
    // A request from place 0 starts the list again, unless the caller asks to keep its rows.
    const isFill = isLazy(table) && (keepRows || params.start > 0);
    await loadWithChildren({ parentId, params, isFill, skipCache });
  };

  function reload() {
    loader.cancelAll();
    forgetChildren(table);
    void fetchRows();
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
    reload,
  });
  return { ...loader, fetchRows, openGroup, reload, revalidate, lazyLoading };
}
