import toColumnState from "../../../core/utils/to-column-state";
import { type ColumnState, type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import readPivotValue from "./read-pivot-value";

/** A column that the pivot model can name for its rows, columns or values. */
export interface PivotField {
  definition: DataTableColumn;
  /** The definition with its defaults, for the callbacks of the app. */
  column: ColumnState;
  /** Whether a person can use it. A derived field follows its column too. */
  isPivotable: boolean;
}

function getDateParts(column: ColumnState): ReadonlyArray<DataTableColumn> {
  const { field, headerName } = column;
  return [
    {
      field: `${field}-year`,
      headerName: `${headerName} (Year)`,
      type: "number",
      valueGetter(_value, row, _column, api) {
        const date = readPivotValue(column, row, api);
        return date instanceof Date ? date.getFullYear() : null;
      },
      // Without a formatter, a locale can write the year as "2,026".
      valueFormatter: (value) => String(value ?? ""),
    },
    {
      field: `${field}-quarter`,
      headerName: `${headerName} (Quarter)`,
      type: "number",
      valueGetter(_value, row, _column, api) {
        const date = readPivotValue(column, row, api);
        if (!(date instanceof Date)) return null;
        return Math.floor(date.getMonth() / 3) + 1;
      },
      valueFormatter: (value) => (value == null ? "" : `Q${value}`),
    },
  ];
}

function getDerivedColumns(
  props: DataTableProps,
  column: ColumnState,
): ReadonlyArray<DataTableColumn> {
  if (props.getPivotDerivedColumns != null) {
    return props.getPivotDerivedColumns(column) ?? [];
  }
  const isDate = column.type === "date" || column.type === "dateTime";
  // A server does not know the generated fields, so the app must name its own.
  return isDate && props.dataSource == null ? getDateParts(column) : [];
}

/**
 * Finds the column behind an entry of the pivot model. A server can pivot by a field that the app
 * gave no column, so only a pivot of loaded rows leaves such a field out.
 */
export function findPivotField(
  props: DataTableProps,
  fields: ReadonlyMap<string, PivotField>,
  field: string,
): PivotField | null {
  const known = fields.get(field) ?? null;
  if (known != null || props.dataSource == null) return known;
  const definition = { field };
  return { definition, column: toColumnState(definition), isPivotable: false };
}

/** Returns the columns of the app by field, each one followed by the fields derived from it. */
export default function getPivotFields(
  props: DataTableProps,
): ReadonlyMap<string, PivotField> {
  const fields = new Map<string, PivotField>();
  for (const definition of props.columns) {
    const column = toColumnState(definition);
    const isPivotable =
      definition.pivotable !== false && column.type !== "actions";
    fields.set(definition.field, { definition, column, isPivotable });
    for (const derived of getDerivedColumns(props, column)) {
      fields.set(derived.field, {
        definition: derived,
        column: toColumnState(derived),
        isPivotable: isPivotable && derived.pivotable !== false,
      });
    }
  }
  return fields;
}
