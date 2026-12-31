import createModel from "../../core/create-model";
import createSelector from "../../core/create-selector";
import { type FeaturePart } from "../../core/feature";
import { type InitialStateInput, type Table } from "../../core/table";
import {
  type FilterItem,
  type FilteringApi,
  type FilteringState,
  type FilterModel,
  type FilterOperator,
} from "./types";
import getFilterOperators from "./utils/get-filter-operators";
import selectFilteredRowIds, {
  getRowIdsOfModel,
} from "./utils/select-filtered-row-ids";

const NO_OPERATORS: ReadonlyArray<FilterOperator> = [];

/** Returns the state of the filter from the initial state. */
export function getFilteringInitialState({
  props,
  initialState,
}: InitialStateInput): FilteringState {
  const model = initialState.filter?.filterModel ?? { items: [] };
  const isSingle = props.disableMultipleColumnsFiltering === true;
  return { filterModel: isSingle ? keepFirstRule(model) : model };
}

/** Returns a model with one rule at most. A shorter model stays the same object. */
function keepFirstRule(model: FilterModel): FilterModel {
  if (model.items.length <= 1) return model;
  return { ...model, items: model.items.slice(0, 1) };
}

/** Returns the model of the app. The selector keeps a cut model the same object between reads. */
const selectGivenModel = createSelector(
  ({ store }: Table) => {
    const { filterModel, disableMultipleColumnsFiltering } = store.getProps();
    return { filterModel, isSingle: disableMultipleColumnsFiltering === true };
  },
  ({ filterModel, isSingle }) =>
    filterModel != null && isSingle ? keepFirstRule(filterModel) : filterModel,
);

function createFilterModel(table: Table) {
  const { getState, getProps, setState } = table.store;
  return createModel(table, {
    readProp: () => selectGivenModel(table),
    readState: () => getState().filterModel,
    writeState: (filterModel) => setState({ filterModel }),
    onChange: (model) => getProps().onFilterModelChange?.(model),
    event: { name: "filterModelChange", toParams: (model) => model },
  });
}

/** Creates an empty rule for a column. Null if a person cannot filter it, or already does. */
function createItem(
  table: Table,
  field: string,
  items: ReadonlyArray<FilterItem>,
): FilterItem | null {
  const column = table.api.getColumn(field);
  if (column == null || column.filterable === false) return null;
  const [operator = null] = getFilterOperators(column);
  if (operator == null) return null;
  let id = 1;
  for (const item of items) {
    if (item.field === field) return null;
    if (typeof item.id === "number" && item.id >= id) id = item.id + 1;
  }
  return { id, field, operator: operator.value };
}

function createApi(table: Table): FilteringApi {
  const model = createFilterModel(table);
  const isSingle = () =>
    table.store.getProps().disableMultipleColumnsFiltering === true;
  const change = (patch: Partial<FilterModel>) =>
    model.set({ ...model.get(), ...patch });

  function upsertFilterItems(changed: ReadonlyArray<FilterItem>) {
    if (changed.length === 0) return;
    const items = [...model.get().items];
    for (const item of changed) {
      const index = items.findIndex(({ id }) => id === item.id);
      if (index === -1) items.push(item);
      else items[index] = item;
    }
    // With one rule at a time, the new rule replaces the old one.
    const isTooLong = isSingle() && items.length > 1;
    change({ items: isTooLong ? changed.slice(-1) : items });
  }

  return {
    getFilterModel: model.get,
    setFilterModel: (next) =>
      model.set(isSingle() ? keepFirstRule(next) : next),
    upsertFilterItem: (item) => upsertFilterItems([item]),
    upsertFilterItems,
    deleteFilterItem(item) {
      const { items } = model.get();
      const kept = items.filter(({ id }) => id !== item.id);
      if (kept.length < items.length) change({ items: kept });
    },
    setFilterLogicOperator: (logicOperator) => change({ logicOperator }),
    setQuickFilterValues: (quickFilterValues) => change({ quickFilterValues }),
    getFilterState: (other) => getRowIdsOfModel(table, other),
    getFilterOperators(field) {
      const column = table.api.getColumn(field);
      return column == null ? NO_OPERATORS : getFilterOperators(column);
    },
    showFilterPanel(field) {
      table.store.batch(() => {
        const { items } = model.get();
        const item = field == null ? null : createItem(table, field, items);
        if (item != null) upsertFilterItems([item]);
        table.api.showPanel("filters");
      });
    },
    hideFilterPanel() {
      if (table.store.getState().openPanel === "filters") table.api.hidePanel();
    },
  };
}

/** Creates the filter: its model, the rules of the columns and the search box. */
export default function createFiltering(
  table: Table,
): FeaturePart<FilteringApi, "filteredRowIds"> {
  return {
    api: createApi(table),
    selectors: { filteredRowIds: () => selectFilteredRowIds(table) },
  };
}
