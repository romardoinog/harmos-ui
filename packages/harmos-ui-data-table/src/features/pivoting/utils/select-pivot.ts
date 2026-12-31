import createSelector from "../../../core/create-selector";
import { type Table } from "../../../core/table";
import { type PivotModel } from "../types";
import getClientPivotGroups from "./get-client-pivot-groups";
import getPivotColumns, {
  getPivotFunction,
  type PivotColumns,
  type PivotValue,
} from "./get-pivot-columns";
import getPivotFields, {
  findPivotField,
  type PivotField,
} from "./get-pivot-fields";
import getPivotRows, { type PivotRows } from "./get-pivot-rows";
import getServerPivotGroups from "./get-server-pivot-groups";
import { type PivotLevel } from "./pivot-groups";

/** What an active pivot shows instead of the columns and the rows of the app. */
export interface Pivot
  extends Pick<PivotColumns, "columns" | "columnGroups">,
    PivotRows {}

const NO_LEVELS: PivotRows["rowLevels"] = new Map();

/** Finds the columns behind the entries of the model that are not hidden. */
function resolveModel(table: Table, model: PivotModel) {
  const props = table.store.getProps();
  const pivotFields = getPivotFields(props);
  const rowFields: Array<PivotField> = [];
  const levels: Array<PivotLevel> = [];
  const values: Array<PivotValue> = [];
  const find = (entry: { field: string; hidden?: boolean }) =>
    entry.hidden === true
      ? null
      : findPivotField(props, pivotFields, entry.field);
  for (const entry of model.rows) {
    const source = find(entry);
    if (source != null) rowFields.push(source);
  }
  for (const entry of model.columns) {
    const source = find(entry);
    const { sort = "asc" } = entry;
    if (source != null) levels.push({ column: source.column, sort });
  }
  for (const entry of model.values) {
    const source = find(entry);
    const { aggFunc } = entry;
    if (source == null) continue;
    const definition = getPivotFunction(props, aggFunc);
    values.push({ source, aggFunc, definition });
  }
  return { rowFields, levels, values };
}

/** Returns the result of the pivot. Read it only while the pivot is active. */
const selectPivot = createSelector(
  (table: Table) => {
    const props = table.store.getProps();
    const { rowsById, serverPivotColumns } = table.store.getState();
    return {
      model: table.api.getPivotModel(),
      rows: rowsById,
      serverPivotColumns,
      columns: props.columns,
      dataSource: props.dataSource,
      aggregationFunctions: props.aggregationFunctions,
      pivotingColDef: props.pivotingColDef,
      getPivotDerivedColumns: props.getPivotDerivedColumns,
    };
  },
  (input, table): Pivot => {
    const { model, rows, pivotingColDef } = input;
    const { rowFields, levels, values } = resolveModel(table, model);
    const hasGroups = levels.length > 0;
    if (input.dataSource != null) {
      const serverColumns = input.serverPivotColumns ?? [];
      const groups = getServerPivotGroups(table, serverColumns, levels);
      const result = getPivotColumns(
        hasGroups ? groups : null,
        values,
        pivotingColDef,
      );
      return { ...result, rows, rowLevels: NO_LEVELS };
    }
    const { groups, paths } = getClientPivotGroups(table, rows, levels);
    const result = getPivotColumns(
      hasGroups ? groups : null,
      values,
      pivotingColDef,
    );
    const { fields } = result;
    return {
      ...result,
      ...getPivotRows(table, { rows, rowFields, values, paths, fields }),
    };
  },
);

export default selectPivot;
