import { type Table } from "../../../core/table";
import { type DataTableColumn } from "../../../types/column";
import { type ComputedColumn } from "../../computed-columns/types";

/** Formats the numbers of a column, for example as an amount of money. */
function getNumberFormatter(
  options: Intl.NumberFormatOptions,
): DataTableColumn["valueFormatter"] {
  const format = new Intl.NumberFormat(undefined, options);
  return (value) =>
    typeof value === "number" ? format.format(value) : String(value ?? "");
}

function createComputedColumn(
  table: Table,
  definition: ComputedColumn,
): DataTableColumn {
  const { field, headerName, description, numberFormat, type } = definition;
  const { computedColDef } = table.store.getProps();
  const overrides =
    typeof computedColDef === "function"
      ? computedColDef(definition)
      : computedColDef;

  function readResult(row: object) {
    const { api } = table;
    return api.getFormulaResult(api.getRowId(row), field)?.value ?? null;
  }

  return {
    headerName,
    description,
    valueFormatter:
      numberFormat == null ? undefined : getNumberFormatter(numberFormat),
    ...overrides,
    // The formula owns the rest, so `computedColDef` cannot change it.
    field,
    type,
    editable: false,
    allowFormulas: false,
    valueGetter: (_value, row) => readResult(row),
    valueSetter: undefined,
    rowSpanValueGetter: undefined,
    groupingValueGetter(_value, row) {
      const result = readResult(row);
      if (result == null || typeof result !== "object") return result;
      return result instanceof Date ? result : result.code;
    },
  };
}

/** Returns the columns that a formula fills. A data source and an active pivot have none. */
export default function getComputedColumns(
  table: Table,
  model: ReadonlyArray<ComputedColumn>,
): ReadonlyArray<DataTableColumn> {
  const columns: Array<DataTableColumn> = [];
  for (const definition of model) {
    columns.push(createComputedColumn(table, definition));
  }
  return columns;
}
