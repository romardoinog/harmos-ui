import { type Table } from "../../../core/table";
import isTableLoading from "../../../core/utils/is-table-loading";
import { ROOT_ROW_ID, type RowId } from "../../rows/types";
import { type PaginationMeta, type PaginationModel } from "../types";
import {
  getKnownCount,
  getPageOfFirstRow,
  hasPages,
  isPagedByServer,
  isSameModel,
  type Pages,
} from "./create-pages";
import selectPagedRows from "./select-paged-rows";

/** Knows which page the rows of a server belong to while the model already names another one. */
export interface ConfirmedPage {
  /** Returns the page of the rows on the screen. It differs from the model only during a load. */
  get: () => PaginationModel;
  /** Takes over the model once its rows are here. Runs at the start and after each change. */
  note: () => void;
  /** Opens the confirmed page again if the last requested page does not exist. */
  goBack: () => void;
  /** Runs on each `setPaginationMeta`. A value from the app or a server is not the table's mark. */
  forgetEnd: (meta: PaginationMeta) => void;
}

/** A page whose rows arrived, with the sort and the filter that they follow. */
interface LoadedPage {
  model: PaginationModel;
  order: string;
}

function hasServerPages(table: Table) {
  return isPagedByServer(table) && hasPages(table);
}

function readOrder({ api }: Table) {
  return JSON.stringify([api.getSortModel(), api.getFilterModel()]);
}

/** Whether a page has no rows, and no count says that it exists. */
function isBehindEnd(table: Table, page: number) {
  if (page === 0 || getKnownCount(table) >= 0) return false;
  return selectPagedRows(table).count === 0;
}

/** Returns the same place with the page size that fits now, because `autoPageSize` decides it. */
function toFittingModel(
  table: Table,
  model: PaginationModel,
  pageSize: number,
): PaginationModel {
  if (table.store.getProps().autoPageSize !== true) return model;
  return { page: getPageOfFirstRow(model, pageSize), pageSize };
}

/** The page that each table marked itself as its last one. */
const ownEnds = new WeakMap<Table, LoadedPage>();

/** The value of the table's own mark. `forget` knows the table's own call by this object. */
const OWN_END: PaginationMeta = { hasNextPage: false };

/**
 * An app whose `paginationMeta` names `hasNextPage` says itself where the rows end. A prop of `{}`
 * says nothing, and an app that mirrors the meta holds it after the table took its mark back.
 */
const isOwner = (table: Table) =>
  table.store.getProps().paginationMeta?.hasNextPage === undefined;

/** An app can mirror the mark into its `paginationMeta` prop, so the object tells whose it is. */
const hasOwnValue = (table: Table) => table.api.getPaginationMeta() === OWN_END;

/**
 * Whether the "no next page" of the table is its own mark. The mark holds for one page of this
 * visit, so `exportState` leaves it out.
 */
export function hasOwnEnd(table: Table): boolean {
  return ownEnds.has(table) && hasOwnValue(table);
}

/**
 * Keeps the mark "no next page" that the table sets itself after a walk behind the last page. The
 * mark holds for one page with one sort and filter, so `drop` takes it back when another one shows.
 */
function createOwnEnd(table: Table, pages: Pick<Pages, "get">) {
  const { getState, setState } = table.store;
  return {
    mark(page: LoadedPage) {
      if (!isOwner(table)) return;
      // A "no next page" that is already there came from the app or a server, and stays theirs.
      if (table.api.getPaginationMeta().hasNextPage === false) return;
      // Before the call, because the app can export the state while the call runs.
      ownEnds.set(table, page);
      table.api.setPaginationMeta(OWN_END);
    },
    /** A value that the app or a server sets is not the table's mark, also if it is equal. */
    forget(next: PaginationMeta) {
      if (next !== OWN_END) ownEnds.delete(table);
    },
    drop() {
      const marked = ownEnds.get(table);
      if (marked == null) return;
      const isSamePage = isSameModel(marked.model, pages.get());
      if (isSamePage && marked.order === readOrder(table)) return;
      ownEnds.delete(table);
      if (hasOwnValue(table)) table.api.setPaginationMeta({});
      // Under a set prop the call writes no state, and the mark would show again without the prop.
      const isStale = getState().paginationMeta === OWN_END;
      if (isStale) setState({ paginationMeta: {} });
    },
  };
}

/**
 * Creates the memory of the confirmed page. It is no state, because `onStateChange` would then run
 * for it. A selector may read it, because it changes only while the table does not load, and `get`
 * returns the model then.
 */
export default function createConfirmedPage(
  table: Table,
  pages: Pick<Pages, "get" | "set">,
): ConfirmedPage {
  const { getState, getProps } = table.store;
  let confirmed: LoadedPage | null = null;
  let notedRows: ReadonlyMap<RowId, object> | null = null;
  let wasLoading = false;
  let hasEmptyAnswer = false;
  // The page before an empty one. Its own answer can still say that a next page exists.
  let lastPage: PaginationModel | null = null;
  const ownEnd = createOwnEnd(table, pages);

  function confirm(model: PaginationModel) {
    const order = readOrder(table);
    const isBack = lastPage != null && isSameModel(lastPage, model);
    const isEnd = isBack && confirmed?.order === order;
    lastPage = null;
    confirmed = { model, order };
    if (isEnd) ownEnd.mark(confirmed);
  }

  return {
    forgetEnd: ownEnd.forget,
    get() {
      if (!hasServerPages(table) || !isTableLoading(table)) return pages.get();
      return confirmed?.model ?? pages.get();
    },
    note() {
      if (!hasServerPages(table)) return;
      // Before the loading check, because the request of another page can start with the change.
      ownEnd.drop();
      if (isTableLoading(table)) {
        wasLoading = true;
        hasEmptyAnswer = false;
        return;
      }
      const { rowsById, branchErrors } = getState();
      // A request starts a moment after the model changes. Until then, the old rows are still here.
      if (rowsById === notedRows) return;
      notedRows = rowsById;
      const isAnswer = wasLoading || getProps().dataSource != null;
      wasLoading = false;
      // A failed request leaves no rows either, but it says nothing about the page.
      if (branchErrors.has(ROOT_ROW_ID)) return;
      // An app without `loading` can take the old rows away before it has the new ones.
      if (isBehindEnd(table, pages.get().page)) hasEmptyAnswer = isAnswer;
      else confirm(pages.get());
    },
    goBack() {
      if (!hasEmptyAnswer) return;
      // An app that ignores the page must not get it again and again.
      hasEmptyAnswer = false;
      // After another sort or filter, the old page holds other rows or does not exist.
      if (confirmed?.order !== readOrder(table)) return;
      const shown = pages.get();
      const target = toFittingModel(table, confirmed.model, shown.pageSize);
      if (isSameModel(target, shown)) return;
      // An empty page after a jump says nothing about the page before the jump.
      const isSameSize = shown.pageSize === target.pageSize;
      lastPage = isSameSize && shown.page === target.page + 1 ? target : null;
      pages.set(target);
    },
  };
}
