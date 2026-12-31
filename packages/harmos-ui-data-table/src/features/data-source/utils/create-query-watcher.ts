import { type Table } from "../../../core/table";
import { type DataSource } from "../types";
import { isLazy } from "./get-request-params";

/** Reads what the answer of the server depends on. `dataSource` has no text, so it is not here. */
function readQuery(table: Table) {
  const { api, store } = table;
  const { treeData, pagination, lazyLoading } = store.getProps();
  const isPivotActive = api.isPivotActive();
  const model = api.getPaginationModel();
  return {
    sortModel: api.getSortModel(),
    filterModel: api.getFilterModel(),
    // A list without pages loads by its scroll position, so only the size counts.
    paginationModel: isLazy(table) ? model.pageSize : model,
    groupFields: api.getRowGroupingModel(),
    aggregationModel: isPivotActive ? null : api.getAggregationModel(),
    pivotModel: isPivotActive ? api.getPivotModel() : null,
    disableAggregation: store.getProps().disableAggregation,
    treeData,
    pagination,
    lazyLoading,
  };
}

function isSameQuery(
  a: ReturnType<typeof readQuery>,
  b: ReturnType<typeof readQuery>,
) {
  for (const key in b) {
    if (!Object.is(Reflect.get(a, key), Reflect.get(b, key))) return false;
  }
  return true;
}

/**
 * Returns a check that calls `onChange` if the answer of the server depends on something new. An
 * app often passes an equal model as a new object, so the check compares the content too.
 */
export default function createQueryWatcher(
  table: Table,
  onChange: () => void,
): () => void {
  let lastDataSource: DataSource | null = null;
  let lastQuery: ReturnType<typeof readQuery> | null = null;
  let lastText = "";

  return () => {
    const { dataSource = null } = table.store.getProps();
    if (dataSource == null) {
      lastDataSource = null;
      return;
    }
    const query = readQuery(table);
    const hasSameSource = Object.is(dataSource, lastDataSource);
    if (hasSameSource && lastQuery != null && isSameQuery(lastQuery, query)) {
      return;
    }
    const text = JSON.stringify(query);
    const hasChanged = !hasSameSource || text !== lastText;
    lastDataSource = dataSource;
    lastQuery = query;
    lastText = text;
    if (hasChanged) onChange();
  };
}
