import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { AGGREGATION_FUNCTIONS } from "../../aggregation/functions";
import { type AggregationFunction } from "../../aggregation/types";
import { type ColumnGroup } from "../../columns/types";
import { type PivotField } from "./get-pivot-fields";
import { getPivotCellKey, type PivotGroup } from "./pivot-groups";

/** One field of the pivot that fills the cells. */
export interface PivotValue {
  source: PivotField;
  aggFunc: string;
  /** Null if the function is unknown. The cells then stay empty. */
  definition: AggregationFunction | null;
}

/** The columns that a pivot shows instead of the ones of the app. */
export interface PivotColumns {
  columns: ReadonlyArray<DataTableColumn>;
  columnGroups: ReadonlyArray<ColumnGroup>;
  /** The field of each column by `getPivotCellKey`, because the app can rename it. */
  fields: ReadonlyMap<string, string>;
}

/** Finds the function of a value field, which the app can replace. */
export function getPivotFunction(
  props: DataTableProps,
  aggFunc: string,
): AggregationFunction | null {
  const functions: Readonly<Record<string, AggregationFunction>> =
    props.aggregationFunctions ?? AGGREGATION_FUNCTIONS;
  // A plain lookup would also find what every object has, for example `constructor`.
  if (!Object.hasOwn(functions, aggFunc)) return null;
  return functions[aggFunc] ?? null;
}

function createValueColumn(
  { source, aggFunc, definition }: PivotValue,
  path: ReadonlyArray<string>,
  pivotingColDef: DataTableProps["pivotingColDef"],
): DataTableColumn {
  const originalField = source.definition.field;
  const field = getPivotCellKey(path, originalField);
  const isFunction = typeof pivotingColDef === "function";
  const overrides = isFunction
    ? pivotingColDef(originalField, path)
    : pivotingColDef;
  // A count has no unit, so the type and the format of the source do not fit it.
  const countOptions =
    definition?.hasCellUnit === false
      ? { type: "number" as const, valueFormatter: undefined }
      : {};
  return {
    ...source.definition,
    ...countOptions,
    headerName: source.column.headerName,
    valueGetter: undefined,
    valueSetter: undefined,
    groupingValueGetter: undefined,
    rowSpanValueGetter: undefined,
    colSpan: undefined,
    allowFormulas: false,
    editable: false,
    filterable: false,
    groupable: false,
    pivotable: false,
    aggregable: false,
    // The aggregation reads the function of a pivot column here.
    availableAggregationFunctions: [aggFunc],
    ...overrides,
    // One object counts for every column, so only the function can give each one a field.
    field: isFunction ? (overrides?.field ?? field) : field,
  };
}

/**
 * Puts one column per value field under each innermost group. `groups` is null for a pivot without
 * column fields, which shows its value fields without groups.
 */
export default function getPivotColumns(
  groups: ReadonlyArray<PivotGroup> | null,
  values: ReadonlyArray<PivotValue>,
  pivotingColDef: DataTableProps["pivotingColDef"],
): PivotColumns {
  const columns: Array<DataTableColumn> = [];
  const fields = new Map<string, string>();

  function addValueColumns(path: ReadonlyArray<string>) {
    const children: Array<{ field: string }> = [];
    for (const value of values) {
      const column = createValueColumn(value, path, pivotingColDef);
      columns.push(column);
      children.push({ field: column.field });
      const cellKey = getPivotCellKey(path, value.source.definition.field);
      fields.set(cellKey, column.field);
    }
    return children;
  }

  function addGroups(
    siblings: ReadonlyArray<PivotGroup>,
    parentPath: ReadonlyArray<string>,
  ): Array<ColumnGroup> {
    const columnGroups: Array<ColumnGroup> = [];
    for (const { key, title, children } of siblings) {
      const path = [...parentPath, key];
      columnGroups.push({
        groupId: JSON.stringify(path),
        headerName: title,
        children:
          children.length === 0
            ? addValueColumns(path)
            : addGroups(children, path),
      });
    }
    return columnGroups;
  }

  if (values.length === 0) return { columns, columnGroups: [], fields };
  if (groups != null) {
    return { columnGroups: addGroups(groups, []), columns, fields };
  }
  addValueColumns([]);
  return { columns, columnGroups: [], fields };
}
