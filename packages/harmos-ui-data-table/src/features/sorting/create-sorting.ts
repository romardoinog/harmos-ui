import createModel from "../../core/create-model";
import createSelector from "../../core/create-selector";
import { type FeaturePart } from "../../core/feature";
import { type InitialStateInput, type Table } from "../../core/table";
import {
  type SortDirection,
  type SortItem,
  type SortingApi,
  type SortingState,
  type SortModel,
} from "./types";
import canPersonSort from "./utils/can-person-sort";
import getSortingOrder from "./utils/get-sorting-order";
import selectSortedRowIds from "./utils/select-sorted-row-ids";

/** Returns the state of the sort from the initial state. */
export function getSortingInitialState({
  props,
  initialState,
}: InitialStateInput): SortingState {
  const model = initialState.sorting?.sortModel ?? [];
  const isSingle = props.disableMultipleColumnsSorting === true;
  return { sortModel: isSingle ? keepFirstItem(model) : model };
}

/** Returns a model with one column at most. A shorter model stays the same object. */
function keepFirstItem(model: SortModel): SortModel {
  return model.length > 1 ? model.slice(0, 1) : model;
}

/** Returns the model of the app. The selector keeps a cut model the same object between reads. */
const selectGivenModel = createSelector(
  ({ store }: Table) => {
    const { sortModel, disableMultipleColumnsSorting } = store.getProps();
    return { sortModel, isSingle: disableMultipleColumnsSorting === true };
  },
  ({ sortModel, isSingle }) =>
    sortModel != null && isSingle ? keepFirstItem(sortModel) : sortModel,
);

function createSortModel(table: Table) {
  const { getState, getProps, setState } = table.store;
  return createModel(table, {
    readProp: () => selectGivenModel(table),
    readState: () => getState().sortModel,
    writeState: (sortModel) => setState({ sortModel }),
    onChange: (model) => getProps().onSortModelChange?.(model),
    event: { name: "sortModelChange", toParams: (model) => model },
  });
}

/** Returns the direction behind the current one, in the order of the column or of the table. */
function getNextDirection(
  table: Table,
  field: string,
  current: SortDirection | null,
): SortDirection | null {
  const order = getSortingOrder(table, field);
  // An order without null starts again at its first direction, because `indexOf` returns -1.
  return order[(order.indexOf(current) + 1) % order.length] ?? null;
}

function createApi(table: Table): SortingApi {
  const model = createSortModel(table);
  const isSingle = () =>
    table.store.getProps().disableMultipleColumnsSorting === true;

  return {
    getSortModel: model.get,
    setSortModel: (items) =>
      model.set(isSingle() ? keepFirstItem(items) : items),
    sortColumn(field, direction, allowMultipleSorting = false) {
      const items = model.get();
      const index = items.findIndex((item) => item.field === field);
      const current = items[index]?.sort ?? null;
      const next =
        direction === undefined
          ? getNextDirection(table, field, current)
          : direction;
      const item: SortItem | null = next == null ? null : { field, sort: next };
      let nextItems = item == null ? [] : [item];
      if (allowMultipleSorting && !isSingle()) {
        // A column that is already in the sort keeps its place.
        const place = index === -1 ? items.length : index;
        nextItems = items.toSpliced(place, 1, ...nextItems);
      }
      if (nextItems.length === 0 && items.length === 0) return;
      model.set(nextItems);
    },
    getSortedRowIds: () => table.selectors.sortedRowIds(),
  };
}

/** Sorts after a click on a title, or after Enter. */
function listenToHeaders(table: Table) {
  const isAlwaysMultiple = () =>
    table.store.getProps().multipleColumnsSortingMode === "always";

  table.events.subscribe("headerClick", ({ field, event }) => {
    if (event.defaultTablePrevented === true) return;
    if (!canPersonSort(table, field)) return;
    const hasModifier = event.shiftKey || event.ctrlKey || event.metaKey;
    table.api.sortColumn(field, undefined, hasModifier || isAlwaysMultiple());
  });
  table.events.subscribe("headerKeyDown", ({ field, event }) => {
    if (event.defaultTablePrevented === true || event.key !== "Enter") return;
    // Ctrl and Enter open the menu of the column.
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (!canPersonSort(table, field)) return;
    // Stops the click that the browser sends to a focused button.
    event.preventDefault();
    table.api.sortColumn(
      field,
      undefined,
      event.shiftKey || isAlwaysMultiple(),
    );
  });
}

/** Creates the sort: its model, the order of the rows, and the clicks on the titles. */
export default function createSorting(
  table: Table,
): FeaturePart<SortingApi, "sortedRowIds"> {
  listenToHeaders(table);
  return {
    api: createApi(table),
    selectors: { sortedRowIds: () => selectSortedRowIds(table) },
  };
}
