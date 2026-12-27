import { getGroupingField } from "../../../core/fields";
import { type DataTableColumn } from "../../../types/column";
import { type DataTableProps } from "../../../types/props";
import { GROUPING_FIELD, type GroupingColumn } from "../../tree/types";

/** What decides which grouping columns a table has. */
export interface GroupingInput {
  sourceColumns: ReadonlyArray<DataTableColumn>;
  /** The fields that make the groups. Empty for tree data. */
  fields: ReadonlyArray<string>;
  columnMode: DataTableProps["rowGroupingColumnMode"];
  groupingColDef: DataTableProps["groupingColDef"];
  /** The title of a column for tree data or for several fields. */
  defaultTitle: string;
}

// The groups follow the model, so a person cannot move, hide or filter their column.
const GROUPING_DEFAULTS = {
  align: "start",
  headerAlign: "start",
  aggregable: false,
  disableReorder: true,
  editable: false,
  filterable: false,
  groupable: false,
  hideable: false,
  pivotable: false,
} as const satisfies Partial<DataTableColumn>;

/** Draws a group with the `renderCell` of its column, and a row with the one of its leaf column. */
function getRenderCell(
  columns: ReadonlyArray<DataTableColumn>,
  leafField: string | null,
): DataTableColumn["renderCell"] {
  const renderers = new Map<string, DataTableColumn["renderCell"]>();
  for (const { field, renderCell } of columns) {
    if (renderCell != null) renderers.set(field, renderCell);
  }
  if (renderers.size === 0) return undefined;
  return (params) => {
    const { type, groupingField } = params.rowNode;
    const field = type === "group" ? groupingField : leafField;
    const renderCell = renderers.get(field ?? "");
    return renderCell == null ? params.formattedValue : renderCell(params);
  };
}

function createGroupingColumn(
  field: string,
  fields: ReadonlyArray<string>,
  input: GroupingInput,
): DataTableColumn {
  const { sourceColumns, groupingColDef } = input;
  const overrides: GroupingColumn =
    (typeof groupingColDef === "function"
      ? groupingColDef({ fields })
      : groupingColDef) ?? {};
  const { leafField = null, mainGroupingCriteria } = overrides;
  const [firstField = ""] = fields;
  const mainField = mainGroupingCriteria ?? leafField ?? firstField;

  const parts: Array<DataTableColumn> = [];
  let main: DataTableColumn | null = null;
  let headerName = input.defaultTitle;
  for (const column of sourceColumns) {
    if (column.field === mainField) main = column;
    const isLevel = fields.includes(column.field);
    if (isLevel || column.field === leafField) parts.push(column);
    if (isLevel && fields.length === 1) {
      headerName = column.headerName ?? column.field;
    }
  }
  return {
    ...GROUPING_DEFAULTS,
    // The names of tree data stand in no other column, but a group repeats the value of its field.
    disableExport: fields.length > 0,
    headerName,
    type: main?.type,
    valueOptions: main?.valueOptions,
    filterOperators: main?.filterOperators,
    renderCell: getRenderCell(parts, leafField),
    ...overrides,
    field,
  };
}

/** Returns the columns that show the tree or the groups: one for all levels, or one per level. */
export default function getGroupingColumns(
  input: GroupingInput,
): ReadonlyArray<DataTableColumn> {
  const { fields, columnMode } = input;
  if (columnMode !== "multiple" || fields.length === 0) {
    return [createGroupingColumn(GROUPING_FIELD, fields, input)];
  }
  const columns: Array<DataTableColumn> = [];
  for (const field of fields) {
    columns.push(createGroupingColumn(getGroupingField(field), [field], input));
  }
  return columns;
}
