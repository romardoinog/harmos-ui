import { type Table } from "../../../core/table";
import { isRestoringPage } from "../../../core/utils/page-restore";
import { type DataTableProps } from "../../../types/props";
import { type FilterModel } from "../../filtering/types";
import { type SortModel } from "../../sorting/types";

/** Tells a new sort or filter, which opens the first page, from the one of a restored state. */
export interface OrderWatch {
  /**
   * Takes a change through the table. Returns whether it opens the first page. For a model that the
   * app controls, the change is only a request, so it does not.
   */
  takeSort: (model: SortModel) => boolean;
  takeFilter: (model: FilterModel) => boolean;
  /** Takes new props, which send no event. Returns whether they open the first page. */
  takeProps: (previous: DataTableProps) => boolean;
  /** Whether the app has not answered a restored filter, so the old one still decides the pages. */
  hasOldFilter: () => boolean;
}

/** Compares the content, because an app often passes an equal model as a new object. */
function isSameModel(a: object | null, b: object) {
  if (a == null) return false;
  return Object.is(a, b) || JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Creates the watch of the sort and the filter. If the app controls them, a restore only asks for
 * its models, and the app passes them later as props. The watch remembers them until then, so that
 * these props do not leave the restored page.
 */
export default function createOrderWatch(table: Table): OrderWatch {
  let awaitedSort: SortModel | null = null;
  let awaitedFilter: FilterModel | null = null;
  let hasOldFilter = false;

  function forget() {
    awaitedSort = null;
    awaitedFilter = null;
    hasOldFilter = false;
  }

  return {
    takeSort(model) {
      if (isRestoringPage(table)) {
        awaitedSort = model;
        return false;
      }
      forget();
      // The app can refuse the request for a controlled model. `takeProps` sees the one it passes.
      return table.store.getProps().sortModel === undefined;
    },
    takeFilter(model) {
      if (isRestoringPage(table)) {
        awaitedFilter = model;
        hasOldFilter = !isSameModel(model, table.api.getFilterModel());
        return false;
      }
      forget();
      return table.store.getProps().filterModel === undefined;
    },
    takeProps(previous) {
      const { sortModel, filterModel } = table.store.getState();
      const sort = table.api.getSortModel();
      const filter = table.api.getFilterModel();
      const hasNewSort = !isSameModel(previous.sortModel ?? sortModel, sort);
      const hasNewFilter = !isSameModel(
        previous.filterModel ?? filterModel,
        filter,
      );
      const isAwaitedSort = isSameModel(awaitedSort, sort);
      const isAwaitedFilter = isSameModel(awaitedFilter, filter);
      if (hasNewSort || isAwaitedSort) awaitedSort = null;
      if (hasNewFilter || isAwaitedFilter) awaitedFilter = null;
      // An app that refuses the filter also ends here, and then gets the last page that exists.
      hasOldFilter = false;
      if (isRestoringPage(table)) return false;
      return (
        (hasNewSort && !isAwaitedSort) || (hasNewFilter && !isAwaitedFilter)
      );
    },
    hasOldFilter: () => hasOldFilter,
  };
}
