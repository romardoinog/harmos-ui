import { type Table } from "../../../core/table";
import isTableLoading from "../../../core/utils/is-table-loading";
import { ROOT_ROW_ID, type RowId } from "../../rows/types";
import { type PaginationModel } from "../types";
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

/**
 * Keeps the mark "no next page" that the table sets itself after a walk behind the last page. The
 * mark holds for one page with one sort and filter, so `drop` takes it back when another one shows.
 */
function createOwnEnd(table: Table, pages: Pick<Pages, "get">) {
  let marked: LoadedPage | null = null;
  // An app that passes `paginationMeta` says itself where the rows end.
  const isOwner = () => table.store.getProps().paginationMeta === undefined;
  return {
    mark(page: LoadedPage) {
      if (!isOwner()) return;
      marked = page;
      table.api.setPaginationMeta({ hasNextPage: false });
    },
    drop() {
      if (marked == null) return;
      const isSamePage = isSameModel(marked.model, pages.get());
      if (isSamePage && marked.order === readOrder(table)) return;
      marked = null;
      if (isOwner()) table.api.setPaginationMeta({});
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
    const isEnd =
      lastPage != null &&
      isSameModel(lastPage, model) &&
      confirmed?.order === order;
    lastPage = null;
    confirmed = { model, order };
    if (isEnd) ownEnd.mark(confirmed);
  }

  return {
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
      const model = pages.get();
      // An app without `loading` can take the old rows away before it has the new ones.
      if (isBehindEnd(table, model.page)) hasEmptyAnswer = isAnswer;
      else confirm(model);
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
      lastPage = target;
      pages.set(target);
    },
  };
}
